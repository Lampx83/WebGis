"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle } from "lucide-react"
import { useTranslation } from "@/lib/use-translation"
import { parameterLabel, parameterUnit } from "../parameters"
import { usePolling } from "../use-polling"

interface AnomalyData {
  device_id: number
  parameter_type: string
  anomaly_detected: boolean
  violation_percentage: number
  readings_count: number
  violations_count: number
  max_value: number
  avg_value: number
  threshold_80_percent: number
  message: string
}

interface Device {
  id: number
  name: string
  type: "weather" | "camera" | "water_level"
}

const PARAMETERS_BY_TYPE: Record<Device["type"], string[]> = {
  weather: ["wind_speed", "rainfall"],
  water_level: ["water_level"],
  camera: [],
}

async function checkWindow(deviceId: number, parameter: string): Promise<AnomalyData[] | null> {
  try {
    const res = await fetch("/api/thresholds/check-window", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device_id: deviceId, parameter_type: parameter }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return Array.isArray(data?.anomalies) ? data.anomalies : null
  } catch {
    return null
  }
}

/** `devices` is null when the device list has never been loaded. */
export function EnvironmentalAnomalyDetector({ devices }: { devices: Device[] | null }) {
  const [result, setResult] = useState<{ anomalies: AnomalyData[]; failed: boolean } | null>(null)
  const { t } = useTranslation()

  // The parent passes a new array on every render: restart only when the set of sensors changes.
  const sensorKey = devices?.map((d) => `${d.id}:${d.type}`).join(",") ?? ""

  usePolling(
    async (isCancelled) => {
      if (!sensorKey) return
      const checks = sensorKey.split(",").flatMap((entry) => {
        const [id, type] = entry.split(":")
        return (PARAMETERS_BY_TYPE[type as Device["type"]] ?? []).map((parameter) => checkWindow(Number(id), parameter))
      })
      const responses = await Promise.all(checks)
      if (isCancelled()) return

      const unique = new Map<string, AnomalyData>()
      for (const anomaly of responses.flatMap((r) => r ?? [])) {
        if (anomaly.anomaly_detected) unique.set(`${anomaly.device_id}:${anomaly.parameter_type}`, anomaly)
      }
      setResult({ anomalies: [...unique.values()], failed: responses.some((r) => r === null) })
    },
    60000, // Check every minute
    sensorKey,
  )

  if (!devices) {
    return <div className="p-4 text-muted-foreground">—</div>
  }

  if (devices.length === 0) {
    return <div className="p-4 text-muted-foreground">{t("common", "noData")}</div>
  }

  if (!result) {
    return <div className="p-4 text-muted-foreground">{t("environmentalMonitor", "checkingForAnomalies")}</div>
  }

  const failure = result.failed && (
    <p role="alert" className="text-sm rounded-lg border border-red-300 bg-red-50 text-red-700 p-3">
      {t("environmentalMonitor", "checkFailed")}
    </p>
  )

  if (result.anomalies.length === 0) {
    return (
      failure || (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-6">
            <p className="text-green-700">{t("environmentalMonitor", "noEnvironmentalAnomaliesDetected")}</p>
          </CardContent>
        </Card>
      )
    )
  }

  return (
    <div className="space-y-4">
      {failure}
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="h-6 w-6 text-orange-600" />
        <h3 className="text-lg font-semibold text-orange-700">
          {t("environmentalMonitor", "environmentalAnomaliesDetected")}
        </h3>
      </div>

      {result.anomalies.map((anomaly) => {
        const device = devices.find((d) => d.id === anomaly.device_id)
        const unit = parameterUnit(anomaly.parameter_type)
        const format = (value: number) => `${Number(value).toFixed(2)} ${unit}`
        return (
          <Card key={`${anomaly.device_id}:${anomaly.parameter_type}`} className="border-orange-300 bg-orange-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex flex-wrap items-center justify-between gap-2">
                <span className="text-orange-900">
                  {device?.name} - {parameterLabel(anomaly.parameter_type, t)}
                </span>
                <span className="text-xs bg-orange-200 text-orange-800 px-3 py-1 rounded-full font-semibold">
                  {Number(anomaly.violation_percentage).toFixed(1)}%
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-orange-800">{anomaly.message}</p>
              <div className="grid grid-cols-2 gap-2 text-xs text-orange-700">
                <div>
                  <p className="font-semibold">{t("environmentalMonitor", "maxValue")}</p>
                  <p>{format(anomaly.max_value)}</p>
                </div>
                <div>
                  <p className="font-semibold">{t("environmentalMonitor", "avgValue")}</p>
                  <p>{format(anomaly.avg_value)}</p>
                </div>
                <div>
                  <p className="font-semibold">{t("environmentalMonitor", "eightPercentThreshold")}</p>
                  <p>{format(anomaly.threshold_80_percent)}</p>
                </div>
                <div>
                  <p className="font-semibold">{t("environmentalMonitor", "readingsIn1h")}</p>
                  <p>
                    {anomaly.readings_count} ({anomaly.violations_count} {t("environmentalMonitor", "overThreshold")})
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
