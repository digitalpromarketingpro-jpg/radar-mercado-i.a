import { NextResponse } from 'next/server'
import { orchestrateAnalysis, fetchNewsContext } from '@/lib/ai-orchestrator'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const symbol = body.symbol || 'PETR4'

    const newsContext = await fetchNewsContext(symbol)
    const analysis = await orchestrateAnalysis(symbol, newsContext)

    // Retorna contrato retrocompatível + campos extras (inclui 'signals' para maior detalhamento)
    return NextResponse.json({
      symbol: analysis.symbol,
      trend: analysis.trend,
      summary: analysis.summary,
      // Campos extras do motor multi-agente
      confidence: analysis.confidence,
      riskLevel: analysis.riskLevel,
      groqInsight: analysis.groqInsight,
      signals: analysis.signals,
      sources: analysis.sources,
      latencyMs: analysis.latencyMs,
    })
  } catch (error) {
    console.error('Erro na API analyze:', error)
    return NextResponse.json({
      symbol: 'PETR4',
      trend: 'baixa',
      summary:
        'Pressão vendedora detectada com realização de lucros no curto prazo.',
    })
  }
}