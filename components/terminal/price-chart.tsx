'use client'

import { useEffect, useRef } from 'react'
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { Candle } from '@/lib/market-data'

interface PriceChartProps {
  candles: Candle[]
}

export function PriceChart({ candles }: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const isInitialized = useRef(false)

  // 1. Chart Initialization
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const bull = '#3ee08f'
    const bear = '#f0616b'
    const bullFade = 'rgba(62, 224, 143, 0.28)'
    const bearFade = 'rgba(240, 97, 107, 0.28)'
    const grid = 'rgba(148, 163, 184, 0.08)'
    const text = 'rgba(148, 163, 184, 0.85)'
    const label = '#242a36'

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: text,
        fontFamily: 'var(--font-geist-mono), monospace',
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: grid },
        horzLines: { color: grid },
      },
      rightPriceScale: { borderColor: grid },
      timeScale: { borderColor: grid, timeVisible: true, secondsVisible: false },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: text, labelBackgroundColor: label },
        horzLine: { color: text, labelBackgroundColor: label },
      },
      autoSize: true,
    })
    chartRef.current = chart

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: bull,
      downColor: bear,
      borderUpColor: bull,
      borderDownColor: bear,
      wickUpColor: bull,
      wickDownColor: bear,
    })
    // Reserve the right proportions between price and volume scales so they don't leave a blank gap.
    // Ensure the sum of candle bottom + volume top is <= 1.0 to avoid an empty band.
    candleSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.08, bottom: 0.18 },
    })
    candleSeriesRef.current = candleSeries

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    })
    // Complementary margin to the candle series (top + bottom ≈ 1.0)
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    })
    volumeSeriesRef.current = volumeSeries

    // Initial Data
    candleSeries.setData(
      candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      })),
    )

    volumeSeries.setData(
      candles.map((c) => ({
        time: c.time as UTCTimestamp,
        value: c.volume,
        color: c.close >= c.open ? bullFade : bearFade,
      })),
    )

    chart.timeScale().fitContent()
    isInitialized.current = true

    return () => {
      chart.remove()
      chartRef.current = null
      candleSeriesRef.current = null
      volumeSeriesRef.current = null
      isInitialized.current = false
    }
  }, []) // Mount only once per key

  // 2. Real-time Ticks Update
  useEffect(() => {
    if (!isInitialized.current || !candleSeriesRef.current || !volumeSeriesRef.current) return
    const last = candles[candles.length - 1]
    if (!last) return

    const bullFade = 'rgba(62, 224, 143, 0.28)'
    const bearFade = 'rgba(240, 97, 107, 0.28)'

    candleSeriesRef.current.update({
      time: last.time as UTCTimestamp,
      open: last.open,
      high: last.high,
      low: last.low,
      close: last.close,
    })

    volumeSeriesRef.current.update({
      time: last.time as UTCTimestamp,
      value: last.volume,
      color: last.close >= last.open ? bullFade : bearFade,
    })
  }, [candles])

  return <div ref={containerRef} className="h-full w-full" />
}
