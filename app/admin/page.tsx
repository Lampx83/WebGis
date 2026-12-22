"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useTranslation } from "@/lib/use-translation"
import { BarChart3, Database, AlertCircle, TrendingUp, Activity, AlertTriangle, CheckCircle2 } from "lucide-react"
import { fetchArray, fetchJson } from "@/components/api-client"

interface AdminStats {
  total_api_calls: number
  error_rate: number
  avg_response_time: number
}

interface Device {
  id: number
  device_id: string
  name: string
  type: string
  status: "online" | "offline" | "error"
  battery_level: number
  last_signal_time: string
}

interface IoTLog {
  id: number
  device_id: number
  data_type: string
  payload: any
  created_at: string
}

export default function AdminDashboard() {
  // null = not loaded (or failed): shown as "—", never as zero.
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [devices, setDevices] = useState<Device[] | null>(null)
  const [logs, setLogs] = useState<IoTLog[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const { t } = useTranslation()

  useEffect(() => {
    ;(async () => {
      const [apiData, devicesData, logsData] = await Promise.all([
        fetchJson("/api/analytics/api-usage?days=1"),
        fetchArray<Device>("/api/devices"),
        fetchJson("/api/logging/iot?limit=5"),
      ])

      if (apiData) {
        const total = Number(apiData.total_calls) || 0
        setStats({
          total_api_calls: total,
          error_rate: total > 0 ? Number(((apiData.error_count / total) * 100).toFixed(2)) : 0,
          avg_response_time: Number(apiData.avg_response_time) || 0,
        })
      }
      if (devicesData) setDevices(devicesData)
      if (Array.isArray(logsData?.logs)) setLogs(logsData.logs)
      setFailed(!apiData || !devicesData || !Array.isArray(logsData?.logs))
      setLoading(false)
    })()
  }, [])

  const countStatus = (status: Device["status"]) =>
    devices ? devices.filter((d) => d.status === status).length : "—"
  const deviceName = (id: number) => devices?.find((d) => d.id === id)?.name ?? `#${id}`

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-foreground">{t("admin", "adminDashboard")}</h2>
        <p className="text-muted-foreground mt-2">{t("admin", "systemOverviewMetrics")}</p>
      </div>

      {failed && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {t("common", "loadFailed")}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("admin", "totalApiCalls24h")}</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total_api_calls ? stats.total_api_calls.toLocaleString() : "—"}</div>
            <p className="text-xs text-muted-foreground">{t("admin", "apiRequestsProcessed")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("admin", "errorRate")}</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.total_api_calls ? `${stats.error_rate}%` : "—"}</div>
            <p className="text-xs text-muted-foreground">{t("admin", "last24Hours")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("admin", "avgResponseTime")}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total_api_calls ? `${stats.avg_response_time}ms` : "—"}</div>
            <p className="text-xs text-muted-foreground">{t("admin", "apiPerformance")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("admin", "activeDevices")}</CardTitle>
            <Activity className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{countStatus("online")}</div>
            <p className="text-xs text-muted-foreground">{t("admin", "onlineDevices")}</p>
          </CardContent>
        </Card>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("admin", "deviceHealth")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span className="text-sm font-medium">{t("admin", "online")}</span>
              </div>
              <span className="text-lg font-bold text-green-600">{countStatus("online")}</span>
            </div>
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                <span className="text-sm font-medium">{t("admin", "offline")}</span>
              </div>
              <span className="text-lg font-bold text-yellow-600">{countStatus("offline")}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <span className="text-sm font-medium">{t("admin", "error")}</span>
              </div>
              <span className="text-lg font-bold text-red-600">{countStatus("error")}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">{t("admin", "recentIotLogs")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {!logs?.length ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {loading ? t("common", "loadingEllipsis") : logs ? t("admin", "noLogsFound") : "—"}
                </p>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="p-3 bg-muted/50 rounded-lg border border-border/50">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium">{deviceName(log.device_id)}</div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{log.data_type}</div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("admin", "deviceStatusPreview")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "deviceName")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "deviceType")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "status")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "battery")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "lastSignal")}</th>
                </tr>
              </thead>
              <tbody>
                {!devices?.length ? (
                  <tr>
                    <td colSpan={5} className="py-4 px-4 text-center text-muted-foreground">
                      {loading ? t("common", "loadingEllipsis") : devices ? t("admin", "noDevices") : "—"}
                    </td>
                  </tr>
                ) : (
                  devices.slice(0, 5).map((device) => (
                    <tr key={device.id} className="border-b border-border hover:bg-muted/50">
                      <td className="py-3 px-4">{device.name}</td>
                      <td className="py-3 px-4 text-xs">{t("deviceTypes", device.type)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            device.status === "online"
                              ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200"
                              : device.status === "offline"
                                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200"
                                : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200"
                          }`}
                        >
                          {t("sidebar", device.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4">{device.battery_level}%</td>
                      <td className="py-3 px-4 text-xs">
                        {device.last_signal_time ? new Date(device.last_signal_time).toLocaleString() : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("admin", "quickActions")}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <a
            href="/admin/devices"
            className="p-4 border border-border rounded-lg hover:bg-muted transition-colors"
            title={t("admin", "manageIotDevices")}
          >
            <h3 className="font-semibold text-foreground mb-1">{t("admin", "deviceManagement")}</h3>
            <p className="text-sm text-muted-foreground">{t("admin", "addEditDeleteDevices")}</p>
          </a>
          <a
            href="/admin/api-management"
            className="p-4 border border-border rounded-lg hover:bg-muted transition-colors"
            title={t("admin", "monitorAnalyzeApiUsage")}
          >
            <h3 className="font-semibold text-foreground mb-1">{t("admin", "apiManagement")}</h3>
            <p className="text-sm text-muted-foreground">{t("admin", "monitorAnalyzeApiUsage")}</p>
          </a>
          <a
            href="/admin/raw-data"
            className="p-4 border border-border rounded-lg hover:bg-muted transition-colors"
            title={t("admin", "viewIotDeviceLogs")}
          >
            <h3 className="font-semibold text-foreground mb-1">{t("admin", "rawDataLogging")}</h3>
            <p className="text-sm text-muted-foreground">{t("admin", "viewIotDeviceLogs")}</p>
          </a>
          <a
            href="/admin/thresholds"
            className="p-4 border border-border rounded-lg hover:bg-muted transition-colors"
            title={t("admin", "configureAlertThresholds")}
          >
            <h3 className="font-semibold text-foreground mb-1">{t("admin", "thresholdSettings")}</h3>
            <p className="text-sm text-muted-foreground">{t("admin", "configureAlertThresholds")}</p>
          </a>
        </CardContent>
      </Card>
    </div>
  )
}
