'use client'

import { useMemo, useState, useEffect } from 'react'
import { ArrowDownRight, ArrowUpRight, ChartCandlestick, TrendingUp, Loader2, Zap, Gem, FlaskConical } from 'lucide-react'
import { formatPrice, marketSentiment, type AssetSeries } from '@/lib/market-data'
import type { PredictiveAnalysis } from '@/lib/ai-orchestrator'
import { PriceChart } from './price-chart'
import { SentimentGauge } from './sentiment-gauge'
import { AssetCard } from './asset-card'
import { RiskBadge } from './risk-badge'
import { cn } from '@/lib/utils'

const timeframes = ['15m', '1H', '4H', '1D', '1S']

interface TerminalProps {
  refreshKey: number
}

export function Terminal({ refreshKey }: TerminalProps) {
  const [symbol, setSymbol] = useState('PETR4')
  const [tf, setTf] = useState('4H')
  const [assets, setAssets] = useState<AssetSeries[]>([])
  const [loading, setLoading] = useState(true)

  const [aiAnalysis, setAiAnalysis] = useState({
    summary: 'Aguardando inicialização da IA...',
    trend: 'neutra',
    loading: true,
    groqInsight: '',
    signals: [] as Array<{ type: string; label: string; value: string; impact: string }>,
    sources: [] as string[],
    latencyMs: 0,
  })
  const [aiLastUpdatedAt, setAiLastUpdatedAt] = useState<number | null>(null)
  // Local clock to force a re-render every second when aiLastUpdatedAt is set
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    let timer: number | undefined
    if (aiLastUpdatedAt) {
      timer = window.setInterval(() => setNow(Date.now()), 1000)
    }
    return () => {
      if (timer) clearInterval(timer)
    }
  }, [aiLastUpdatedAt])

  const [predictiveData, setPredictiveData] = useState<PredictiveAnalysis | null>(null)
  const [predictiveLoading, setPredictiveLoading] = useState(true)

  useEffect(() => {
    async function fetchMarketData() {
      try {
        setLoading(true)
        const response = await fetch('/api/market', { cache: 'no-store' })
        const data = await response.json()
        setAssets(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error(error)
        setAssets([])
      } finally {
        setLoading(false)
      }
    }

    fetchMarketData()
  }, [refreshKey])

  // ─── REALTIME SIMULATION TICKER ─────────────────────────────────────────────
  useEffect(() => {
    if (assets.length === 0) return

    const interval = setInterval(() => {
      setAssets((prev) =>
        prev.map((asset) => {
          // Generate noise between -0.05% and +0.05%
          const noise = 1 + (Math.random() * 0.001 - 0.0005)
          const newPrice = asset.price * noise

          const newCandles = [...(asset.candles || [])]
          if (newCandles.length > 0) {
            const lastIdx = newCandles.length - 1
            const last = newCandles[lastIdx]
            
            // Update the latest candle to simulate a live tick
            newCandles[lastIdx] = {
              ...last,
              close: newPrice,
              high: Math.max(last.high, newPrice),
              low: Math.min(last.low, newPrice),
              volume: last.volume + Math.floor(Math.random() * 5000),
            }
          }

          // Estimate the new percentage change relatively
          const ratio = newPrice / asset.price
          const newChange = (asset.change + 100) * ratio - 100

          return {
            ...asset,
            price: newPrice,
            change: newChange,
            candles: newCandles,
          }
        })
      )
    }, 1000)

    return () => clearInterval(interval)
  }, [assets.length]) // Only bind when assets are loaded

  useEffect(() => {
    async function fetchAI() {
      setAiAnalysis((prev) => ({
        ...prev,
        loading: true,
        summary: 'Consultando agente de IA e processando sentimento...',
      }))

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol }),
        })
        const data = await response.json()

        if (data.summary) {
          setAiAnalysis({
            summary: data.summary,
            trend: data.trend,
            loading: false,
            groqInsight: data.groqInsight || '',
          signals: data.signals || [],
          sources: data.sources || [],
          latencyMs: data.latencyMs || 0,
        })
        setAiLastUpdatedAt(Date.now())
        } else {
        setAiAnalysis((prev) => ({ ...prev, loading: false, summary: 'Não foi possível gerar a análise agora.' }))
        setAiLastUpdatedAt(Date.now())
        }
      } catch (error) {
        console.error(error)
        setAiAnalysis({
          summary: 'Erro de conexão com os agentes IA.',
          trend: 'neutra',
          loading: false,
          groqInsight: '',
          sources: [],
          latencyMs: 0,
        })
      }
    }

    if (symbol) {
      fetchAI()
    }
  }, [symbol, refreshKey])

  // Fetch predictive data from multi-agent endpoint
  useEffect(() => {
    async function fetchPredictive() {
      setPredictiveLoading(true)
      try {
        const response = await fetch('/api/predict', {
          method: 'POST',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol }),
        })
        const data: PredictiveAnalysis = await response.json()
        setPredictiveData(data)
      } catch (error) {
        console.error('[Predict]', error)
        setPredictiveData(null)
      } finally {
        setPredictiveLoading(false)
      }
    }

    if (symbol) {
      fetchPredictive()
    }
  }, [symbol, refreshKey])

  const active = useMemo<AssetSeries>(
    () => assets.find((a) => a.symbol === symbol) ?? assets[0],
    [assets, symbol],
  )
  const sentiment = useMemo(() => marketSentiment(assets), [assets])
  const positive = active?.change >= 0

  const dayHigh = active?.candles?.length ? Math.max(...active.candles.slice(-6).map((c) => c.high)) : 0
  const dayLow = active?.candles?.length ? Math.min(...active.candles.slice(-6).map((c) => c.low)) : 0


  return (
    <main className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 md:px-8">
      {/* Symbol tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {loading ? (
          <span className="text-sm text-muted-foreground">Carregando ativos reais...</span>
        ) : assets.length === 0 ? (
          <span className="text-sm text-muted-foreground">Não foi possível carregar os ativos no momento.</span>
        ) : (
          assets.map((a) => {
            const on = a.symbol === symbol
            return (
              <button
                key={a.symbol}
                onClick={() => setSymbol(a.symbol)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                  on
                    ? 'border-primary/50 bg-primary/10 text-primary'
                    : 'border-border/70 bg-panel/50 text-muted-foreground hover:text-foreground',
                )}
              >
                <span className="font-mono">{a.symbol}</span>
                <span className={cn('tabular text-xs', a.change >= 0 ? 'text-bull' : 'text-bear')}>
                  {a.change >= 0 ? '+' : ''}
                  {a.change.toFixed(2)}%
                </span>
              </button>
            )
          })
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Chart panel */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-xl shadow-xl shadow-black/5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/40 bg-card/40 px-5 py-4">
            <div className="flex items-baseline gap-3">
              <div className="flex items-center gap-2">
                <ChartCandlestick className="h-5 w-5 text-primary" />
                <span className="font-mono text-lg font-semibold">{active?.symbol ?? '—'}</span>
              </div>
              {active ? (
                <>
                  <span className="text-2xl font-semibold tabular tracking-tight">
                    {formatPrice(active.symbol, active.price)}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 text-sm font-medium tabular',
                      positive ? 'text-bull' : 'text-bear',
                    )}
                  >
                    {positive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    {positive ? '+' : ''}
                    {active.change.toFixed(2)}%
                  </span>
                </>
              ) : null}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border/70 bg-panel/50 p-1">
              {timeframes.map((t) => (
                <button
                  key={t}
                  onClick={() => setTf(t)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    tf === t ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* OHLC strip */}
          <div className="flex flex-wrap gap-x-6 gap-y-1 border-b border-border/70 px-5 py-2.5 text-xs">
            <Stat label="Máx. 24h" value={active ? formatPrice(active.symbol, dayHigh) : '—'} tone="text-bull" />
            <Stat label="Mín. 24h" value={active ? formatPrice(active.symbol, dayLow) : '—'} tone="text-bear" />
            <Stat label="Volume" value={active?.candles?.length ? `${(active.candles.at(-1)!.volume / 1_000_000).toFixed(2)}M` : '—'} />
            <Stat label="Timeframe" value={tf} />
          </div>

          <div className="h-[360px] md:h-[420px] w-full p-2">
            {active ? <PriceChart key={active.symbol} candles={active.candles} /> : null}
          </div>
        </section>

        {/* Sentiment sidebar */}
        <aside className="flex flex-col gap-5">
          <div className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/5 p-5">
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold uppercase tracking-wider">
                Termômetro de Sentimento
              </h2>
            </div>
            <SentimentGauge
              key={refreshKey}
              score={sentiment.score}
              bull={sentiment.bull}
              bear={sentiment.bear}
              neutral={sentiment.neutral}
              total={sentiment.total}
            />
          </div>

          <div className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/5 p-5 transition-colors hover:border-border/60">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Leitura da IA
            </h3>
            
            {/* AI Analysis */}
            {aiAnalysis.loading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Analisando mercado com IA…
              </div>
            ) : (
              <div className="space-y-3">
                {/* Groq insight */}
                {aiAnalysis.groqInsight && (
                  <div className="rounded-lg border border-border/50 bg-panel/40 px-3 py-2">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Zap className="h-3 w-3 text-amber-400" />
                      <span className="text-[10px] font-medium uppercase tracking-wider text-amber-400/80">Técnico · Groq</span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground/85">{aiAnalysis.groqInsight}</p>
                  </div>
                )}

                {/* Signals (when available) */}
                {aiAnalysis.signals && aiAnalysis.signals.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {aiAnalysis.signals.map((s, i) => (
                        <span
                          key={i}
                          className={cn(
                            'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium',
                            s.impact === 'positive' ? 'bg-green-900/30 text-bull' : s.impact === 'negative' ? 'bg-red-900/30 text-bear' : 'bg-panel/30 text-muted-foreground',
                          )}
                          title={s.value}
                        >
                          {s.label}
                        </span>
                      ))}
                    </div>
                    <div className="text-[12px] text-muted-foreground">Sinais detectados ({aiAnalysis.signals.length})</div>
                  </div>
                )}

                {/* Fallback: if no individual insights, show summary */}
                {!aiAnalysis.groqInsight && (
                      <div>
                        <p className="text-sm leading-relaxed text-foreground/90">{aiAnalysis.summary}</p>
                        {/* Show a lightweight last-updated hint so users see the widget refreshed */}
                        {aiLastUpdatedAt && (
                              <p className="mt-2 text-[11px] text-muted-foreground">Atualizado há {Math.max(0, Math.round((now - aiLastUpdatedAt) / 1000))}s</p>
                        )}
                      </div>
                    )}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between rounded-xl border border-border/40 bg-gradient-to-br from-panel/80 to-panel/40 px-3 py-2.5 shadow-sm">
              <span className="text-xs font-medium text-muted-foreground">Recomendação do modelo</span>
              <span
                className={cn(
                  'text-sm font-bold',
                  aiAnalysis.trend === 'baixa'
                    ? 'text-bear drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                    : aiAnalysis.trend === 'alta'
                      ? 'text-bull drop-shadow-[0_0_8px_rgba(34,197,94,0.5)]'
                      : 'text-neutral',
                )}
              >
                {aiAnalysis.trend === 'baixa' ? 'Reduzir' : aiAnalysis.trend === 'alta' ? 'Acumular' : 'Aguardar'}
              </span>
            </div>

            {/* Source + latency footer */}
            {!aiAnalysis.loading && aiAnalysis.sources.length > 0 && (
              <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  {aiAnalysis.sources.includes('groq') && <Zap className="h-2.5 w-2.5 text-amber-400" />}
                  {aiAnalysis.sources.includes('simulated') && <FlaskConical className="h-2.5 w-2.5" />}
                  {aiAnalysis.sources.join(' + ')}
                </span>
                {aiAnalysis.latencyMs > 0 && (
                  <span className="tabular">{aiAnalysis.latencyMs}ms</span>
                )}
              </div>
            )}
          </div>

          {/* Risk Matrix Badge — NEW */}
          <RiskBadge data={predictiveData} loading={predictiveLoading} />
        </aside>
      </div>

      {/* Asset grid */}
      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Ativos monitorados
          </h2>
          <span className="text-xs text-muted-foreground">{assets.length} ativos · atualizado agora</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {assets.map((a) => (
            <AssetCard
              key={a.symbol}
              asset={a}
              active={a.symbol === symbol}
              onSelect={() => setSymbol(a.symbol)}
              hasPredictive={predictiveData?.symbol === a.symbol}
            />
          ))}
        </div>
      </div>
    </main>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('tabular font-medium', tone ?? 'text-foreground')}>{value}</span>
    </div>
  )
}