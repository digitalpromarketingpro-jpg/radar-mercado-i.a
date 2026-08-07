'use client'

import { Activity, Radar, Sparkles, Loader2 } from 'lucide-react'
import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

export function TerminalHeader() {
  const [now, setNow] = useState<string>('')
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    const update = () =>
      setNow(
        new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      )
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [])

  // Função que faz o botão funcionar e recarregar os dados da IA
  const handleAnalyze = () => {
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 md:px-8">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
            <Radar className="h-5 w-5 text-primary" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-primary" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight md:text-lg">
              Radar de Mercado <span className="text-primary">IA</span>
            </h1>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Motor de sentimento quantitativo · Groq LLaMA 3.1
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-border/70 bg-panel/60 px-3 py-1.5 text-xs md:flex">
            <span className="flex h-2 w-2 items-center justify-center">
              <span className="absolute h-2 w-2 animate-ping rounded-full bg-bull/60" />
              <span className="h-2 w-2 rounded-full bg-bull" />
            </span>
            <span className="text-muted-foreground">Mercado aberto</span>
            <span className="tabular text-foreground">{now}</span>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-border/70 bg-panel/60 px-3 py-1.5 text-xs text-muted-foreground lg:flex">
            <Activity className="h-3.5 w-3.5 text-primary" />
            Latência 42ms
          </div>

          <button 
            onClick={handleAnalyze}
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.02] active:scale-95 disabled:opacity-70 disabled:pointer-events-none"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isPending ? 'Analisando...' : 'Analisar mercado'}
          </button>
        </div>
      </div>
    </header>
  )
}