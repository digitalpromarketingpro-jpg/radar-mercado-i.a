'use client'

import { ArrowDownRight, ArrowUpRight, Minus, Sparkles, BrainCircuit } from 'lucide-react'
import type { AssetSeries } from '@/lib/market-data'
import { formatPrice } from '@/lib/market-data'
import { Sparkline } from './sparkline'
import { cn } from '@/lib/utils'

const trendMeta = {
  alta: { label: 'Alta', cls: 'text-bull border-bull/30 bg-bull/10' },
  baixa: { label: 'Baixa', cls: 'text-bear border-bear/30 bg-bear/10' },
  neutra: { label: 'Neutra', cls: 'text-neutral border-neutral/30 bg-neutral/10' },
} as const

interface AssetCardProps {
  asset: AssetSeries
  active: boolean
  onSelect: () => void
  hasPredictive?: boolean
}

export function AssetCard({ asset, active, onSelect, hasPredictive }: AssetCardProps) {
  const positive = asset.change >= 0
  const meta = trendMeta[asset.trend]

  return (
    <button
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        'group relative flex w-full flex-col gap-4 rounded-2xl border bg-card/70 p-5 text-left transition-all duration-300',
        'hover:-translate-y-0.5 hover:bg-card',
        active
          ? 'border-primary/50 glow-primary'
          : 'border-border/70 hover:border-border',
      )}
    >
      {/* header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-base font-semibold tracking-tight">{asset.symbol}</span>
            {active && (
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-primary">
                No gráfico
              </span>
            )}
            {hasPredictive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-400/10 border border-blue-400/20 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-blue-400">
                <BrainCircuit className="h-2.5 w-2.5" />
                Multi-IA
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{asset.name}</p>
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium tabular',
            positive ? 'border-bull/30 bg-bull/10 text-bull' : 'border-bear/30 bg-bear/10 text-bear',
          )}
        >
          {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {positive ? '+' : ''}
          {asset.change.toFixed(2)}%
        </span>
      </div>

      {/* price + sparkline */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <span className="text-xl font-semibold tabular tracking-tight">
            {formatPrice(asset.symbol, asset.price)}
          </span>
        </div>
        <Sparkline data={asset.sparkline} positive={positive} className="h-10 w-28" />
      </div>

      {/* trend + confidence */}
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium',
            meta.cls,
          )}
        >
          {asset.trend === 'alta' && <ArrowUpRight className="h-3.5 w-3.5" />}
          {asset.trend === 'baixa' && <ArrowDownRight className="h-3.5 w-3.5" />}
          {asset.trend === 'neutra' && <Minus className="h-3.5 w-3.5" />}
          Tendência IA · {meta.label}
        </span>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Confiança do modelo</span>
          <span className="tabular text-foreground">{asset.confidence}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-700',
              asset.trend === 'baixa' ? 'bg-bear' : asset.trend === 'alta' ? 'bg-bull' : 'bg-neutral',
            )}
            style={{ width: `${asset.confidence}%` }}
          />
        </div>
      </div>

      {/* reason */}
      <div className="rounded-xl border border-border/60 bg-panel/60 p-3">
        <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Sparkles className="h-3 w-3 text-primary" />
          Motivo principal
        </div>
        <p className="mt-1 text-sm font-medium text-foreground/90">{asset.reason}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{asset.summary}</p>
      </div>
    </button>
  )
}
