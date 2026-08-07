export type Trend = 'alta' | 'baixa' | 'neutra'

export interface Asset {
  symbol: string
  name: string
  price: number
  change: number // percent
  trend: Trend
  confidence: number // 0-100 IA confidence
  reason: string
  summary: string
  sparkline: number[]
}

export interface Candle {
  time: number // unix seconds
  open: number
  high: number
  low: number
  close: number
  volume: number
}

/** Deterministic pseudo-random so server/client render matches (no hydration drift). */
function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function generateCandles(
  seed: number,
  start: number,
  count = 160,
  stepSeconds = 60 * 60 * 4,
): Candle[] {
  const rand = seeded(seed)
  const candles: Candle[] = []
  let price = start
  let time = Math.floor(Date.now() / 1000) - count * stepSeconds
  // round to step
  time -= time % stepSeconds

  for (let i = 0; i < count; i++) {
    const drift = (rand() - 0.48) * start * 0.012
    const vol = start * (0.004 + rand() * 0.014)
    const open = price
    const close = Math.max(start * 0.4, open + drift)
    const high = Math.max(open, close) + rand() * vol
    const low = Math.min(open, close) - rand() * vol
    const volume = Math.round(2_000_000 + rand() * 9_000_000)
    candles.push({
      time,
      open: +open.toFixed(2),
      high: +high.toFixed(2),
      low: +low.toFixed(2),
      close: +close.toFixed(2),
      volume,
    })
    price = close
    time += stepSeconds
  }
  return candles
}

function sparkFromCandles(candles: Candle[], n = 32): number[] {
  const slice = candles.slice(-n)
  return slice.map((c) => c.close)
}

export interface AssetSeries extends Asset {
  candles: Candle[]
}

const seeds: Record<string, { seed: number; start: number }> = {
  PETR4: { seed: 42, start: 38.4 },
  VALE3: { seed: 7, start: 61.2 },
  BTC: { seed: 991, start: 61250 },
  USD: { seed: 300, start: 5.42 },
  IBOV: { seed: 555, start: 131400 },
}

export const assets: AssetSeries[] = [
  {
    symbol: 'PETR4',
    name: 'Petróleo Brasileiro S.A. — Petrobras',
    trend: 'baixa',
    confidence: 72,
    reason: 'Ibovespa em movimento de correção',
    summary:
      'Pressão vendedora no setor de energia com queda do petróleo Brent e realização de lucros após topo local.',
    ...priceFrom('PETR4'),
  },
  {
    symbol: 'VALE3',
    name: 'Vale S.A.',
    trend: 'neutra',
    confidence: 54,
    reason: 'Minério de ferro com baixa volatilidade',
    summary:
      'Fluxo equilibrado entre compradores e vendedores; mercado aguarda dados de demanda da China antes de definir direção.',
    ...priceFrom('VALE3'),
  },
  {
    symbol: 'BTC',
    name: 'Bitcoin / USD',
    trend: 'baixa',
    confidence: 68,
    reason: 'Falha de segurança em exchange asiática',
    summary:
      'Aumento de aversão a risco no mercado cripto após incidente de segurança; volume de venda elevado nas últimas horas.',
    ...priceFrom('BTC'),
  },
  {
    symbol: 'USD',
    name: 'Dólar Comercial / BRL',
    trend: 'neutra',
    confidence: 49,
    reason: 'Sem notícia macro relevante',
    summary:
      'Câmbio lateralizado à espera de decisão do Copom; fluxo estrangeiro estável mantém o par sem tendência clara.',
    ...priceFrom('USD'),
  },
  {
    symbol: 'IBOV',
    name: 'Ibovespa',
    trend: 'baixa',
    confidence: 63,
    reason: 'Expectativas em torno do Copom',
    summary:
      'Investidores reduzem exposição a renda variável antes da decisão de juros, com peso de bancos e commodities.',
    ...priceFrom('IBOV'),
  },
]

function priceFrom(symbol: string): Pick<Asset, 'price' | 'change' | 'sparkline'> & {
  candles: Candle[]
} {
  const { seed, start } = seeds[symbol]
  const candles = generateCandles(seed, start)
  const last = candles[candles.length - 1]
  const prev = candles[candles.length - 2]
  const change = ((last.close - prev.close) / prev.close) * 100
  return {
    price: last.close,
    change: +change.toFixed(2),
    sparkline: sparkFromCandles(candles),
    candles,
  }
}

export function getAsset(symbol: string): AssetSeries {
  return assets.find((a) => a.symbol === symbol) ?? assets[0]
}

/** Aggregate market sentiment for the gauge. */
export function marketSentiment(sourceAssets: Array<Asset | AssetSeries> = assets) {
  const weights = { alta: 1, neutra: 0.5, baixa: 0 }
  const data = sourceAssets.length ? sourceAssets : assets
  const score =
    (data.reduce((acc, a) => acc + weights[a.trend] * a.confidence, 0) /
      data.reduce((acc, a) => acc + a.confidence, 0)) *
    100
  const bull = data.filter((a) => a.trend === 'alta').length
  const bear = data.filter((a) => a.trend === 'baixa').length
  const neutral = data.filter((a) => a.trend === 'neutra').length
  return { score: Math.round(score), bull, bear, neutral, total: data.length }
}

export function formatPrice(symbol: string, value: number) {
  if (symbol === 'BTC') return `US$ ${value.toLocaleString('en-US')}`
  if (symbol === 'IBOV') return value.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' pts'
  if (symbol === 'USD') return `R$ ${value.toFixed(4)}`
  return `R$ ${value.toFixed(2)}`
}
