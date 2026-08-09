'use client'

import { useState } from 'react'
import { TerminalHeader } from '@/components/terminal/terminal-header'
import { Terminal } from '@/components/terminal/terminal'

export default function Page() {
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div className="relative min-h-screen">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 grid-noise opacity-[0.5]" aria-hidden />
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] opacity-60"
        style={{
          background:
            'radial-gradient(60% 100% at 50% 0%, oklch(0.78 0.17 158 / 0.10), transparent 70%)',
        }}
        aria-hidden
      />
      <div className="relative">
        <TerminalHeader onAnalyze={() => setRefreshKey((prev) => prev + 1)} />
        <Terminal refreshKey={refreshKey} />
      </div>
    </div>
  )
}
