import { NextResponse } from 'next/server'
import YahooFinance from 'yahoo-finance2'
import { assets as fallbackAssets, type AssetSeries, type Candle } from '@/lib/market-data'
export const revalidate = 60 // Revalida a cada 60 segundos (ISR cache)

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] })

const marketConfig = [
  { symbol: 'PETR4', name: 'Petróleo Brasileiro S.A. — Petrobras', yahoo: 'PETR4.SA' },
  { symbol: 'VALE3', name: 'Vale S.A.', yahoo: 'VALE3.SA' },
  { symbol: 'BTC', name: 'Bitcoin / USD', yahoo: 'BTC-USD' },
  { symbol: 'USD', name: 'Dólar Comercial / BRL', yahoo: 'BRL=X' },
  { symbol: 'IBOV', name: 'Ibovespa', yahoo: '^BVSP' },
] as const

function toTrend(change: number) {
  if (change > 0.35) return 'alta'
  if (change < -0.35) return 'baixa'
  return 'neutra'
}

function toConfidence(change: number) {
  const abs = Math.abs(change)
  return Math.min(95, Math.max(55, Math.round(abs * 1.6 + 55)))
}

function toReason(symbol: string, change: number) {
  if (symbol === 'USD') {
    return change >= 0 ? 'Câmbio pressionado por fluxo externo' : 'Câmbio com alívio após ajuste recente'
  }

  if (symbol === 'IBOV') {
    return change >= 0 ? 'Boa absorção de oferta no índice' : 'Pressão vendedora sobre o benchmark local'
  }

  if (symbol === 'BTC') {
    return change >= 0 ? 'Risco apetecido no mercado cripto' : 'Aversão a risco no segmento digital'
  }

  return change >= 0 ? 'Momento positivo com fluxo comprador' : 'Momento negativo com realização de lucros'
}

function toSummary(symbol: string, change: number, price: number) {
  const direction = change > 0 ? 'subiu' : change < 0 ? 'caiu' : 'foi lateral'
  const formatted = symbol === 'BTC' ? `US$ ${price.toLocaleString('en-US')}` : symbol === 'USD' ? `R$ ${price.toFixed(4)}` : symbol === 'IBOV' ? `${price.toLocaleString('pt-BR')} pts` : `R$ ${price.toFixed(2)}`

  return `${symbol} ${direction} para ${formatted} no cenário atual, com movimento refletindo o sentimento do mercado.`
}

function normalizeCandles(quotes: Array<{ timestamp?: number | null; date?: string | Date | null; open?: number | null; high?: number | null; low?: number | null; close?: number | null; volume?: number | null }>): Candle[] {
  if (!quotes?.length) return []

  return quotes
    .filter((q) => typeof q.close === 'number')
    .slice(-120)
    .map((q) => ({
      time: (q.timestamp ?? Math.floor(new Date(q.date ?? Date.now()).getTime() / 1000)) as number,
      open: Number((q.open ?? q.close ?? 0).toFixed(2)),
      high: Number((q.high ?? q.close ?? 0).toFixed(2)),
      low: Number((q.low ?? q.close ?? 0).toFixed(2)),
      close: Number((q.close ?? 0).toFixed(2)),
      volume: q.volume ?? 0,
    }))
}

function toAsset(meta: (typeof marketConfig)[number], quote: any, candles: Candle[]): AssetSeries {
  const price = Number(quote?.regularMarketPrice ?? quote?.price ?? candles[candles.length - 1]?.close ?? 0)
  const previousClose = Number(quote?.previousClose ?? candles[candles.length - 2]?.close ?? price)
  const change = previousClose ? ((price - previousClose) / previousClose) * 100 : 0
  const trend = toTrend(change)
  const confidence = toConfidence(change)
  const sparkline = candles.slice(-32).map((c) => c.close)

  return {
    symbol: meta.symbol,
    name: meta.name,
    price: Number(price.toFixed(meta.symbol === 'USD' ? 4 : meta.symbol === 'IBOV' ? 0 : 2)),
    change: Number(change.toFixed(2)),
    trend,
    confidence,
    reason: toReason(meta.symbol, change),
    summary: toSummary(meta.symbol, change, price),
    sparkline,
    candles,
  }
}

function fallbackAsset(symbol: string): AssetSeries {
  return fallbackAssets.find((asset) => asset.symbol === symbol) ?? fallbackAssets[0]
}

export async function GET() {
  try {
    const results = await Promise.all(
      marketConfig.map(async (meta) => {
        try {
          const [quote, history] = await Promise.all([
            yahooFinance.quote(meta.yahoo),
            yahooFinance.chart(meta.yahoo, {
              period1: Math.floor(Date.now() / 1000) - 60 * 60 * 24 * 120,
              period2: Math.floor(Date.now() / 1000),
              interval: '1d',
            }),
          ])

          const candles = normalizeCandles(history?.quotes ?? [])

          if (!quote || !quote.regularMarketPrice) {
            throw new Error(`Sem cotação para ${meta.yahoo}`)
          }

          return toAsset(meta, quote, candles)
        } catch (error) {
          console.error(`Erro ao buscar dados reais para ${meta.symbol}:`, error)
          return fallbackAsset(meta.symbol)
        }
      }),
    )

    return NextResponse.json(results)
  } catch (error) {
    console.error('Erro geral no endpoint de mercado:', error)
    return NextResponse.json(fallbackAssets)
  }
}
