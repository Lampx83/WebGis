"use client"

import { useEffect, useState } from "react"
import { format } from "date-fns"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { useTranslation } from "@/lib/use-translation"

export interface ReportProps {
  deviceId: number
  startDate: Date
  endDate: Date
}

interface TrendReportProps extends ReportProps {
  moduleType: "environmental" | "water_level"
  readingType?: string
  unit?: string
  statisticsTitle: string
  trendTitle: string
  seriesNames: { avg: string; min: string; max: string }
}

interface Row {
  date: string // YYYY-MM-DD, a Vietnam calendar day
  avg_value: number | null
  min_value: number | null
  max_value: number | null
}

interface Stats {
  avg_value: number | null
  min_value: number | null
  max_value: number | null
  std_dev: number | null
}

interface Result {
  query: string
  rows: Row[]
  stats: Stats | null
  error: string
}

const toNumber = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v))

export function TrendReport(props: TrendReportProps) {
  const { deviceId, startDate, endDate, moduleType, readingType, unit, seriesNames } = props
  const [result, setResult] = useState<Result | null>(null)
  const { t, language } = useTranslation()

  const query = new URLSearchParams({
    moduleType,
    deviceId: String(deviceId),
    ...(readingType ? { readingType } : {}),
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  }).toString()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      let next: Result = { query, rows: [], stats: null, error: "" }
      try {
        const [historicalRes, statsRes] = await Promise.all([
          fetch(`/api/reports/historical?${query}&aggregation=daily`),
          fetch(`/api/reports/statistics?${query}`),
        ])
        const historical = await historicalRes.json().catch(() => null)
        const statistics = await statsRes.json().catch(() => null)

        if (!historicalRes.ok || !statsRes.ok) {
          next.error = historical?.error || statistics?.error || `HTTP ${historicalRes.status}/${statsRes.status}`
        } else {
          const rows: Row[] = (historical?.data ?? []).map((r: any) => ({
            date: String(r.date).slice(0, 10),
            avg_value: toNumber(r.avg_value),
            min_value: toNumber(r.min_value),
            max_value: toNumber(r.max_value),
          }))
          rows.sort((a, b) => a.date.localeCompare(b.date))
          next = { query, rows, stats: statistics?.stats ?? null, error: "" }
        }
      } catch (error) {
        console.error("Error fetching report data:", error)
        next.error = "network"
      }
      if (!cancelled) setResult(next)
    })()
    return () => {
      cancelled = true
    }
  }, [query])

  if (result?.query !== query) {
    return <div className="text-center py-8">{t("reports", "loadingData")}</div>
  }

  // Calendar days are built from their parts: parsing "YYYY-MM-DD" as a Date would shift with the timezone.
  const formatDay = (day: string) => {
    const [y, m, d] = day.split("-").map(Number)
    if (!y || !m || !d) return day
    const spansYears = startDate.getFullYear() !== endDate.getFullYear()
    const date = new Date(y, m - 1, d)
    if (language === "vi") return format(date, spansYears ? "dd/MM/yy" : "dd/MM")
    return format(date, spansYears ? "MMM d, yy" : "MMM d")
  }

  const statCards: Array<[string, number | null]> = [
    [t("reports", "average"), toNumber(result.stats?.avg_value)],
    [t("reports", "minimum"), toNumber(result.stats?.min_value)],
    [t("reports", "maximum"), toNumber(result.stats?.max_value)],
    [t("reports", "stdDev"), toNumber(result.stats?.std_dev)],
  ]

  return (
    <div className="space-y-6">
      {result.error && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {t("common", "loadFailed")}
          {result.error !== "network" && ` (${result.error})`}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{props.statisticsTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {statCards.map(([label, value]) => (
              <div key={label}>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-2xl font-bold">
                  {value === null ? t("reports", "notAvailable") : `${value}${unit ? ` ${unit}` : ""}`}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{props.trendTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          {result.rows.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-muted-foreground">{t("common", "noData")}</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={result.rows} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={formatDay} />
                <YAxis />
                <Tooltip labelFormatter={(day) => formatDay(String(day))} />
                <Legend />
                <Line type="monotone" dataKey="avg_value" stroke="#0088FE" name={seriesNames.avg} strokeWidth={2} />
                <Line type="monotone" dataKey="min_value" stroke="#00C49F" name={seriesNames.min} strokeWidth={2} />
                <Line type="monotone" dataKey="max_value" stroke="#FFBB28" name={seriesNames.max} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
