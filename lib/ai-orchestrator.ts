// ─────────────────────────────────────────────────────────────────────────────
// lib/ai-orchestrator.ts — Motor Preditivo Multi-Agente
// Orquestra chamadas paralelas a Groq (Llama 3.3 70B) e Gemini 1.5 Pro,
// consolida resultados com pesos, e fornece fallback simulado inteligente.
// ─────────────────────────────────────────────────────────────────────────────

export type Trend = 'alta' | 'baixa' | 'neutra'
export type RiskLevel = 'baixo' | 'moderado' | 'elevado' | 'crítico'
export type SignalImpact = 'positive' | 'negative' | 'neutral'
export type SignalType = 'technical' | 'macro' | 'sentiment' | 'risk'
export type AgentSource = 'groq' | 'simulated'

export interface Signal {
  type: SignalType
  label: string
  value: string
  impact: SignalImpact
}

export interface PredictiveAnalysis {
  symbol: string
  trend: Trend
  confidence: number
  riskLevel: RiskLevel
  summary: string
  groqInsight: string
  signals: Signal[]
  sources: AgentSource[]
  latencyMs: number
}

// ─── Agent response contracts ───────────────────────────────────────────────

interface GroqAgentResult {
  tendencia: Trend
  confianca: number
  risco: RiskLevel
  insight: string
  sinais: Array<{ tipo: string; label: string; valor: string; impacto: string }>
}

// ─── Groq Agent ─────────────────────────────────────────────────────────────

const GROQ_SYSTEM_PROMPT = `Você é um analista financeiro quantitativo especializado em análise técnica e macro.
Retorne ESTRITAMENTE um JSON válido (sem markdown, sem backticks) com estas chaves:
{
  "tendencia": "alta" | "baixa" | "neutra",
  "confianca": número de 0 a 100,
  "risco": "baixo" | "moderado" | "elevado" | "crítico",
  "insight": "frase curta sobre o cenário geral",
  "sinais": [
    { "tipo": "technical" | "macro", "label": "nome do sinal", "valor": "descrição curta", "impacto": "positive" | "negative" | "neutral" }
  ]
}
Foque em: momentum, notícias do mercado, fluxo e dados técnicos.
Máximo 5 sinais. Seja direto e analítico.`

async function callGroqAgent(
  symbol: string,
  context: string,
): Promise<GroqAgentResult> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('GROQ_API_KEY não configurada')

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: GROQ_SYSTEM_PROMPT },
        { role: 'user', content: `Ativo: ${symbol}. Contexto: ${context}` },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 512,
    }),
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error?.message || `Groq HTTP ${response.status}`)
  }

  return JSON.parse(data.choices[0].message.content) as GroqAgentResult
}

// ─── Consolidation ──────────────────────────────────────────────────────────

const GROQ_WEIGHT = 0.4
const GEMINI_WEIGHT = 0.6

function normalizeTrend(value: string | undefined): Trend {
  if (value === 'alta' || value === 'baixa' || value === 'neutra') return value
  return 'neutra'
}

function normalizeRisk(value: string | undefined): RiskLevel {
  if (
    value === 'baixo' ||
    value === 'moderado' ||
    value === 'elevado' ||
    value === 'crítico'
  )
    return value
  return 'moderado'
}

function normalizeImpact(value: string | undefined): SignalImpact {
  if (value === 'positive' || value === 'negative' || value === 'neutral') return value
  return 'neutral'
}

function normalizeSignalType(value: string | undefined): SignalType {
  if (
    value === 'technical' ||
    value === 'macro' ||
    value === 'sentiment' ||
    value === 'risk'
  )
    return value
  return 'technical'
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

function consolidateResults(
  groqResult: GroqAgentResult | null,
): Omit<PredictiveAnalysis, 'symbol' | 'sources' | 'latencyMs'> {
  // Trend
  const trend = groqResult ? normalizeTrend(groqResult.tendencia) : 'neutra'
  
  // Confidence
  const confidence = groqResult ? clamp(groqResult.confianca ?? 50, 0, 100) : 50

  // Risk
  const riskLevel = groqResult ? normalizeRisk(groqResult.risco) : confidence < 40 ? 'elevado' : confidence < 60 ? 'moderado' : 'baixo'

  // Insights
  const groqInsight = groqResult?.insight || 'Agente de IA indisponível.'
  const summary = groqInsight

  // Signals
  const signals: Signal[] = []
  if (groqResult?.sinais) {
    for (const s of groqResult.sinais.slice(0, 5)) {
      signals.push({
        type: normalizeSignalType(s.tipo),
        label: s.label || 'Sinal',
        value: s.valor || '',
        impact: normalizeImpact(s.impacto),
      })
    }
  }

  return {
    trend,
    confidence,
    riskLevel,
    summary,
    groqInsight,
    signals,
  }
}

// ─── Simulated Fallback ─────────────────────────────────────────────────────

const SIMULATED_DATA: Record<
  string,
  Omit<PredictiveAnalysis, 'symbol' | 'sources' | 'latencyMs'>
> = {
  PETR4: {
    trend: 'baixa',
    confidence: 72,
    riskLevel: 'moderado',
    summary:
      'Pressão vendedora no setor de energia com queda do Brent. Cenário fiscal doméstico adiciona cautela ao papel.',
    groqInsight:
      'RSI em 38 com divergência negativa no MACD; suporte em R$ 36,80 sob teste.',
    signals: [
      { type: 'technical', label: 'RSI Sobrevendido', value: 'RSI em 38', impact: 'negative' },
      { type: 'macro', label: 'Brent em queda', value: '-2.1% no dia', impact: 'negative' },
      { type: 'risk', label: 'Risco fiscal', value: 'Incerteza orçamentária', impact: 'negative' },
    ],
  },
  VALE3: {
    trend: 'neutra',
    confidence: 54,
    riskLevel: 'moderado',
    summary:
      'Minério estável aguardando dados da China. Fluxo equilibrado entre compradores e vendedores.',
    groqInsight:
      'Bandas de Bollinger contraídas; lateralização com volume decrescente.',
    signals: [
      { type: 'technical', label: 'Bollinger contraído', value: 'Volatilidade mínima', impact: 'neutral' },
      { type: 'macro', label: 'PMI China', value: '50.1 — limiar', impact: 'neutral' },
    ],
  },
  BTC: {
    trend: 'alta',
    confidence: 66,
    riskLevel: 'moderado',
    summary:
      'Fluxo institucional via ETFs mantém pressão compradora. Halving recente sustenta narrativa de escassez.',
    groqInsight:
      'Média de 200 períodos como suporte dinâmico; volume comprador acima da média em 3 dos últimos 5 dias.',
    signals: [
      { type: 'technical', label: 'MA200 como suporte', value: 'Preço acima da média', impact: 'positive' },
      { type: 'macro', label: 'ETFs institucionais', value: 'Fluxo positivo', impact: 'positive' },
      { type: 'sentiment', label: 'Fear & Greed', value: 'Ganância moderada (65)', impact: 'positive' },
    ],
  },
  USD: {
    trend: 'neutra',
    confidence: 49,
    riskLevel: 'baixo',
    summary:
      'Câmbio lateralizado à espera do Copom. Fluxo estrangeiro estável mantém o par sem tendência clara.',
    groqInsight:
      'Canal estreito entre R$ 5,38 e R$ 5,46; sem rompimento significativo.',
    signals: [
      { type: 'technical', label: 'Canal lateral', value: 'R$ 5,38 — R$ 5,46', impact: 'neutral' },
      { type: 'macro', label: 'Copom', value: 'Decisão pendente', impact: 'neutral' },
    ],
  },
  IBOV: {
    trend: 'baixa',
    confidence: 63,
    riskLevel: 'moderado',
    summary:
      'Índice pressionado por realização em bancos e commodities. Expectativa de juros elevados reforça aversão.',
    groqInsight:
      'Suporte em 128.500 pts sob pressão; IFR14 em 42 com viés descendente.',
    signals: [
      { type: 'technical', label: 'IFR descendente', value: 'IFR14 em 42', impact: 'negative' },
      { type: 'macro', label: 'Fed hawkish', value: 'Ata com tom restritivo', impact: 'negative' },
      { type: 'risk', label: 'Fluxo estrangeiro', value: 'Saída líquida R$ 1.2B', impact: 'negative' },
    ],
  },
}

function getSimulatedAnalysis(
  symbol: string,
): Omit<PredictiveAnalysis, 'symbol' | 'sources' | 'latencyMs'> {
  return (
    SIMULATED_DATA[symbol] ?? {
      trend: 'neutra',
      confidence: 50,
      riskLevel: 'moderado',
      summary: 'Dados preditivos simulados — conecte a API do Groq para análise real.',
      groqInsight: 'Agente em modo simulado.',
      signals: [],
    }
  )
}

// ─── News Fetcher (shared) ──────────────────────────────────────────────────

const newsCache: Record<string, { content: string; timestamp: number }> = {}
const NEWS_CACHE_TTL = 1000 * 60 * 15 // 15 minutos

export async function fetchNewsContext(symbol: string): Promise<string> {
  const now = Date.now()
  if (newsCache[symbol] && now - newsCache[symbol].timestamp < NEWS_CACHE_TTL) {
    return newsCache[symbol].content
  }

  try {
    const newsKey = process.env.NEWS_API_KEY
    if (!newsKey) throw new Error('No news key')

    const queryMap: Record<string, string> = {
      USD: 'Dólar câmbio Brasil',
      IBOV: 'Ibovespa bolsa',
      BTC: 'Bitcoin crypto',
      PETR4: 'Petrobras ações',
      VALE3: 'Vale mineração',
    }
    const query = queryMap[symbol] || symbol
    const res = await fetch(
      `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&language=pt&pageSize=3&apiKey=${newsKey}`,
    )
    const data = await res.json()
    if (res.ok && data.articles?.length) {
      const content = data.articles.map((a: { title: string }) => a.title).join('. ')
      newsCache[symbol] = { content, timestamp: now }
      return content
    }
  } catch {
    // silent fallback
  }
  
  const fallback = `Mercado financeiro com movimentações recentes de liquidez para o ativo ${symbol}.`
  // Armazena fallback em cache mas por apenas 1 minuto para evitar spams em caso de erro
  newsCache[symbol] = { content: fallback, timestamp: now - NEWS_CACHE_TTL + 60000 }
  return fallback
}

// ─── Main Orchestrator ──────────────────────────────────────────────────────

export async function orchestrateAnalysis(
  symbol: string,
  context?: string,
): Promise<PredictiveAnalysis> {
  const t0 = performance.now()
  const newsContext = context || (await fetchNewsContext(symbol))

  const hasGroq = !!process.env.GROQ_API_KEY

  if (!hasGroq) {
    const simulated = getSimulatedAnalysis(symbol)
    return {
      symbol,
      ...simulated,
      sources: ['simulated'],
      latencyMs: Math.round(performance.now() - t0),
    }
  }

  let groqResult: GroqAgentResult | null = null

  try {
    groqResult = await callGroqAgent(symbol, newsContext)
  } catch (error) {
    console.error('[Orchestrator] Groq falhou:', error)
  }

  if (!groqResult) {
    console.warn('[Orchestrator] Agente falhou — usando simulação')
    const simulated = getSimulatedAnalysis(symbol)
    return {
      symbol,
      ...simulated,
      sources: ['simulated'],
      latencyMs: Math.round(performance.now() - t0),
    }
  }

  const consolidated = consolidateResults(groqResult)

  return {
    symbol,
    ...consolidated,
    sources: ['groq'],
    latencyMs: Math.round(performance.now() - t0),
  }
}
