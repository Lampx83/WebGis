"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useTranslation } from "@/lib/use-translation"
import { apiError, fetchArray } from "./api-client"
import { parameterLabel } from "./parameters"
import { usePolling } from "./use-polling"

interface Alert {
  id: number
  alert_type: string
  title: string
  description: string | null
  severity: string
  created_at: string
  device_name?: string
}

const PREFIX = "threshold:"

/** Active alerts raised by threshold evaluation, with a "Resolve" action (operator role). */
export function ThresholdAlerts() {
  const { t, language } = useTranslation()
  const [alerts, setAlerts] = useState<Alert[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [error, setError] = useState("")
  const [resolving, setResolving] = useState<number | null>(null)

  usePolling(async (isCancelled) => {
    const data = await fetchArray<Alert>("/api/alerts?status=active&limit=500")
    if (isCancelled()) return
    if (data) setAlerts(data.filter((a) => a.alert_type?.startsWith(PREFIX)))
    setLoadFailed(!data)
  }, 30000)

  const resolve = async (id: number) => {
    setResolving(id)
    setError("")
    try {
      const res = await fetch(`/api/alerts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved" }),
      })
      if (!res.ok) {
        setError(await apiError(res, t("thresholds", "resolveFailed")))
        return
      }
      setAlerts((previous) => previous?.filter((a) => a.id !== id) ?? null)
    } catch {
      setError(t("common", "serverUnreachable"))
    } finally {
      setResolving(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("thresholds", "thresholdViolations")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {(error || loadFailed) && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error || t("alerts", "loadFailed")}
          </p>
        )}
        {!alerts ? (
          <p className="text-sm text-muted-foreground">{loadFailed ? "—" : t("common", "loadingEllipsis")}</p>
        ) : alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("thresholds", "noViolations")}</p>
        ) : (
          alerts.map((alert) => (
            <div key={alert.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {alert.device_name} · {parameterLabel(alert.alert_type.slice(PREFIX.length), t)}
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                      alert.severity === "high" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {t("severity", alert.severity)}
                  </span>
                </p>
                {alert.description && <p className="text-sm text-muted-foreground">{alert.description}</p>}
                <p className="text-xs text-muted-foreground">
                  {new Date(alert.created_at).toLocaleString(language === "vi" ? "vi-VN" : "en-GB")}
                </p>
              </div>
              <Button variant="outline" size="sm" disabled={resolving === alert.id} onClick={() => resolve(alert.id)}>
                {t("thresholds", "resolve")}
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
