'use client'

import { Loader2, ShieldAlert, Zap, Gem, FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'
import type {
  PredictiveAnalysis,
  RiskLevel,
  Signal,
  AgentSource,
} from '@/lib/ai-orchestrator'

// ─── Risk level visual config ───────────────────────────────────────────────

const riskConfig: Record<
  RiskLevel,
  { label: string; cls: string; bg: string; glow: string }
> = {
  baixo: {
    label: 'Baixo',
    cls: 'text-bull',
    bg: 'bg-bull/10 border-bull/25',
    glow: 'shadow-[0_0_12px_-3px] shadow-bull/20',
  },
  moderado: {
    label: 'Moderado',
    cls: 'text-neutral',
    bg: 'bg-neutral/10 border-neutral/25',
    glow: 'shadow-[0_0_12px_-3px] shadow-neutral/20',
  },
  elevado: {
    label: 'Elevado',
    cls: 'text-orange-400',
    bg: 'bg-orange-400/10 border-orange-400/25',
    glow: 'shadow-[0_0_12px_-3px] shadow-orange-400/20',
  },
  crítico: {
    label: 'Crítico',
    cls: 'text-bear',
    bg: 'bg-bear/10 border-bear/25',
    glow: 'shadow-[0_0_12px_-3px] shadow-bear/30',
  },
}

const impactColors = {
  positive: 'text-bull border-bull/20 bg-bull/8',
  negative: 'text-bear border-bear/20 bg-bear/8',
  neutral: 'text-muted-foreground border-border/40 bg-panel/40',
}

const sourceIcons: Record<AgentSource, { icon: typeof Zap; label: string; cls: string }> = {
  groq: { icon: Zap, label: 'Groq', cls: 'text-amber-400' },
  gemini: { icon: Gem, label: 'Gemini', cls: 'text-blue-400' },
  simulated: { icon: FlaskConical, label: 'Simulado', cls: 'text-muted-foreground' },
}

// ─── Component ──────────────────────────────────────────────────────────────

interface RiskBadgeProps {
  data: PredictiveAnalysis | null
  loading: boolean
}

export function RiskBadge({ data, loading }: RiskBadgeProps) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/60 p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold uppercase tracking-wider">
            Matriz de Risco IA
          </h3>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 py-6">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-xs text-muted-foreground">
            Processando agentes preditivos…
          </span>
        </div>
      </div>
    )
  }

  if (!data) return null

  const risk = riskConfig[data.riskLevel] ?? riskConfig.moderado

  return (
    <div className="rounded-2xl border border-border/70 bg-card/60 p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold uppercase tracking-wider">
            Matriz de Risco IA
          </h3>
        </div>
        {/* Source badges */}
        <div className="flex items-center gap-1">
          {data.sources.map((src) => {
            const cfg = sourceIcons[src]
            const Icon = cfg.icon
            return (
              <span
                key={src}
                className="inline-flex items-center gap-1 rounded-full border border-border/50 bg-panel/50 px-2 py-0.5 text-[10px]"
                title={cfg.label}
              >
                <Icon className={cn('h-3 w-3', cfg.cls)} />
                <span className="text-muted-foreground">{cfg.label}</span>
              </span>
            )
          })}
        </div>
      </div>

      {/* Risk Level Pill */}
      <div
        className={cn(
          'mb-4 flex items-center justify-between rounded-xl border px-3 py-2.5',
          risk.bg,
          risk.glow,
        )}
      >
        <span className="text-xs text-muted-foreground">Nível de Risco</span>
        <span className={cn('text-sm font-bold uppercase tracking-wide', risk.cls)}>
          {risk.label}
        </span>
      </div>

      {/* Confidence bar */}
      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">Confiança consolidada</span>
          <span className="tabular text-foreground font-medium">
            {data.confidence}%
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-700',
              data.trend === 'baixa'
                ? 'bg-bear'
                : data.trend === 'alta'
                  ? 'bg-bull'
                  : 'bg-neutral',
            )}
            style={{ width: `${data.confidence}%` }}
          />
        </div>
      </div>

      {/* Predictive Signals */}
      {data.signals.length > 0 && (
        <div className="mb-3">
          <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Sinais preditivos
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {data.signals.map((signal: Signal, i: number) => (
              <span
                key={i}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium',
                  impactColors[signal.impact],
                )}
                title={signal.value}
              >
                {signal.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Latency */}
      <div className="mt-3 flex items-center justify-between rounded-lg border border-border/40 bg-panel/40 px-2.5 py-1.5 text-[10px] text-muted-foreground">
        <span>Latência do motor</span>
        <span className="tabular font-medium text-foreground">
          {data.latencyMs}ms
        </span>
      </div>
    </div>
  )
}
