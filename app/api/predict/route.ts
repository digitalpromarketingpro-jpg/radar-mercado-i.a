import { NextResponse } from 'next/server'
import { orchestrateAnalysis, type PredictiveAnalysis } from '@/lib/ai-orchestrator'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const symbol = body.symbol || 'PETR4'

    const analysis: PredictiveAnalysis = await orchestrateAnalysis(symbol)

    return NextResponse.json(analysis)
  } catch (error) {
    console.error('[/api/predict] Erro:', error)
    return NextResponse.json(
      {
        symbol: 'PETR4',
        trend: 'neutra',
        confidence: 50,
        riskLevel: 'moderado',
        summary: 'Erro ao processar predição — dados de fallback retornados.',
        groqInsight: 'Indisponível',
        geminiInsight: 'Indisponível',
        signals: [],
        sources: ['simulated'],
        latencyMs: 0,
      } satisfies PredictiveAnalysis,
      { status: 200 },
    )
  }
}
