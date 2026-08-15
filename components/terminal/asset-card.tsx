'use client'

import { useEffect, useRef, useState } from 'react'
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

  const [flash, setFlash] = useState<'up' | 'down' | null>(null)
  const prevPrice = useRef(asset.price)

  useEffect(() => {
    if (asset.price > prevPrice.current) {
      setFlash('up')
      setTimeout(() => setFlash(null), 500)
    } else if (asset.price < prevPrice.current) {
      setFlash('down')
      setTimeout(() => setFlash(null), 500)
    }
    prevPrice.current = asset.price
  }, [asset.price])

  return (
    <button
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        'group relative flex w-full flex-col gap-4 rounded-2xl border bg-card/60 backdrop-blur-md p-5 text-left transition-all duration-300',
        'hover:-translate-y-1 hover:bg-card/80 hover:shadow-xl hover:shadow-black/5',
        active
          ? 'border-primary/50 bg-card/90 shadow-[0_0_20px_-3px_hsl(var(--primary)/0.2)] ring-1 ring-primary/30'
          : 'border-border/50 hover:border-border/80',
      )}
    >
      {/* header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-base font-semibold tracking-tight">{asset.symbol}</span>
            {active && (
              <span className="flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary shadow-sm shadow-primary/10">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
                </span>
                No gráfico
              </span>
            )}
            {hasPredictive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-500 shadow-sm shadow-blue-500/10">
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
          <span className={cn(
            "text-xl font-semibold tabular tracking-tight transition-colors duration-300",
            flash === 'up' ? 'text-bull drop-shadow-[0_0_8px_rgba(62,224,143,0.5)]' : flash === 'down' ? 'text-bear drop-shadow-[0_0_8px_rgba(240,97,107,0.5)]' : ''
          )}>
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
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary/50">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-1000 ease-out shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]',
              asset.trend === 'baixa' ? 'bg-gradient-to-r from-bear/70 to-bear' : asset.trend === 'alta' ? 'bg-gradient-to-r from-bull/70 to-bull' : 'bg-gradient-to-r from-neutral/70 to-neutral',
            )}
            style={{ width: `${asset.confidence}%` }}
          />
        </div>
      </div>

      {/* reason */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-panel/80 to-panel/40 p-3.5 shadow-sm backdrop-blur-sm transition-colors group-hover:border-border/60">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary animate-pulse" />
          <span className="bg-gradient-to-r from-muted-foreground to-muted-foreground/70 bg-clip-text text-transparent">Motivo principal</span>
        </div>
        <p className="mt-1.5 text-sm font-medium text-foreground/90">{asset.reason}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground/90">{asset.summary}</p>
      </div>
    </button>
  )
}
