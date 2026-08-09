'use client'

import { useEffect, useState } from 'react'

interface SentimentGaugeProps {
  score: number // 0-100
  bull: number
  bear: number
  neutral: number
  total: number
}

function label(score: number) {
  if (score >= 70) return { text: 'Ganância', tone: 'text-bull' }
  if (score >= 55) return { text: 'Otimista', tone: 'text-bull' }
  if (score >= 45) return { text: 'Neutro', tone: 'text-neutral' }
  if (score >= 30) return { text: 'Cauteloso', tone: 'text-bear' }
  return { text: 'Medo', tone: 'text-bear' }
}

export function SentimentGauge({ score, bull, bear, neutral, total }: SentimentGaugeProps) {
  const [animated, setAnimated] = useState(0)

  useEffect(() => {
    const t = requestAnimationFrame(() => setAnimated(score))
    return () => cancelAnimationFrame(t)
  }, [score])

  const size = 220
  const stroke = 16
  const r = (size - stroke) / 2
  const cx = size / 2
  const cy = size / 2
  // 270° arc (gauge), starting at 135°
  const startAngle = 135
  const sweep = 270
  const circumference = 2 * Math.PI * r
  const arcLen = (sweep / 360) * circumference
  const progress = (animated / 100) * arcLen
  const { text, tone } = label(score)

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-[0deg]">
          <defs>
            <linearGradient id="gauge-grad" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--bear)" />
              <stop offset="50%" stopColor="var(--neutral)" />
              <stop offset="100%" stopColor="var(--bull)" />
            </linearGradient>
          </defs>
          {/* track */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="var(--border)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${arcLen} ${circumference}`}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
            opacity={0.5}
          />
          {/* progress */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="url(#gauge-grad)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${progress} ${circumference}`}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
            style={{ transition: 'stroke-dasharray 1.1s cubic-bezier(0.22,1,0.36,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-semibold tabular tracking-tight">{Math.round(animated)}</span>
          <span className={`mt-1 text-sm font-medium ${tone}`}>{text}</span>
          <span className="mt-0.5 text-[11px] uppercase tracking-widest text-muted-foreground">
            Índice IA
          </span>
        </div>
      </div>

      <div className="mt-2 grid w-full grid-cols-3 gap-2 text-center">
        <Legend dot="bg-bull" value={bull} label="Alta" />
        <Legend dot="bg-neutral" value={neutral} label="Neutro" />
        <Legend dot="bg-bear" value={bear} label="Baixa" />
      </div>
      <div className="mt-3 text-center text-xs uppercase tracking-[0.24em] text-muted-foreground">
        {total} ativos monitorados
      </div>
    </div>
  )
}

function Legend({ dot, value, label }: { dot: string; value: number; label: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-panel/60 px-2 py-2">
      <div className="flex items-center justify-center gap-1.5">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        <span className="text-sm font-semibold tabular">{value}</span>
      </div>
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
    </div>
  )
}
