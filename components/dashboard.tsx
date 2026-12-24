"use client"

import { useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import "leaflet/dist/leaflet.css"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, CheckCircle, AlertTriangle, Wifi, Menu, X, Maximize2, Minimize2, Expand, Shrink, Map as MapIcon } from "lucide-react"
import { WarningPanel } from "./warning-panel"
import { DeviceStatus } from "./device-status"
import { MonitoringModules } from "./monitoring-modules"
import { AirQualityModule } from "./modules/air-quality-module"
import { CCTVModule } from "./modules/cctv-module"
import { WaterLevelModule } from "./modules/water-level-module"
import { LanguageSwitcher } from "./language-switcher"
import { useTranslation } from "@/lib/use-translation"
import Link from "next/link"
import { EnvironmentalAnomalyDetector } from "./modules/environmental-anomaly-detector"
import { MaritimeSecurityMonitor } from "./modules/maritime-security-monitor"
import { fetchArray, fetchJson } from "./api-client"
import { moduleKey, moduleLabel } from "./module-names"
import { parameterLabel } from "./parameters"
import { usePolling } from "./use-polling"

const MapComponent = dynamic(() => import("./map-component").then((mod) => ({ default: mod.MapComponent })), {
  ssr: false,
  loading: () => <div className="h-80 bg-muted rounded-lg flex items-center justify-center">Loading Map...</div>,
})

interface Device {
  id: number
  device_id: string
  name: string
  type: "weather" | "camera" | "water_level"
  latitude: number
  longitude: number
  status: "online" | "offline" | "error"
  battery_level: number
  last_signal_time: string
  has_alert?: boolean
  alert_type?: string
  alert_severity?: string
}

interface MonitoringStatus {
  modules: Array<{
    name: string
    total_devices: number
    normal_count: number
    warning_count: number
    alarm_count: number
    unconnected_count?: number
  }>
  summary: {
    total_devices: number
    normal_count: number
    warning_count: number
    alarm_count: number
    unconnected_count?: number
  }
}

export function Dashboard() {
  // null until the first successful load, so a failed fetch never reads as "0 devices".
  const [devices, setDevices] = useState<Device[] | null>(null)
  const [monitoringStatus, setMonitoringStatus] = useState<MonitoringStatus | null>(null)
  const [selectedModule, setSelectedModule] = useState<string>("overview")
  const [loading, setLoading] = useState(true)
  const [alertDevices, setAlertDevices] = useState<Device[]>([])
  const [detections, setDetections] = useState<any[]>([])
  const [fetchFailed, setFetchFailed] = useState(false)
  const [detectionsFailed, setDetectionsFailed] = useState(false)
  const [lastSuccess, setLastSuccess] = useState<Date | null>(null)
  const { t, language } = useTranslation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [mapLarge, setMapLarge] = useState(false)
  const [mapFullscreen, setMapFullscreen] = useState(false)

  // Allow ESC to leave fullscreen map.
  useEffect(() => {
    if (!mapFullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMapFullscreen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [mapFullscreen])

  // Refresh every 30 seconds. A failed request keeps the last known data.
  usePolling(async (isCancelled) => {
    const [devicesData, statusData, alertsData] = await Promise.all([
      fetchArray<Device>("/api/devices"),
      fetchJson("/api/monitoring-status"),
      fetchArray<Device>("/api/devices/with-alerts"),
    ])
    if (isCancelled()) return

    const statusOk = Boolean(statusData?.summary)
    if (devicesData) setDevices(devicesData)
    if (statusOk) setMonitoringStatus(statusData)
    if (alertsData) setAlertDevices(alertsData.filter((d) => d.has_alert))

    const ok = Boolean(devicesData && statusOk && alertsData)
    setFetchFailed(!ok)
    if (ok) setLastSuccess(new Date())
    setLoading(false)
  }, 30000)

  usePolling(async (isCancelled) => {
    const data = await fetchArray<any>("/api/security/detections?limit=10")
    if (isCancelled()) return
    if (data) setDetections(data)
    setDetectionsFailed(!data)
  }, 15000)

  // The map marks alerting devices with the data of /api/devices/with-alerts.
  const mapDevices = useMemo(() => {
    const alerts = new Map(alertDevices.map((d) => [d.id, d]))
    return (devices ?? []).map((device) => {
      const alert = alerts.get(device.id)
      return alert
        ? { ...device, has_alert: true, alert_type: alert.alert_type, alert_severity: alert.alert_severity }
        : device
    })
  }, [devices, alertDevices])

  const deviceList = devices ?? []
  const sensorDevices = devices?.filter((d) => d.type === "weather" || d.type === "water_level") ?? null
  const summary = monitoringStatus?.summary
  const lastSuccessText = lastSuccess ? lastSuccess.toLocaleTimeString(language === "vi" ? "vi-VN" : "en-GB") : "—"

  const selectModule = (name: string) => {
    setSelectedModule(name === "overview" ? name : moduleKey(name))
    setSidebarOpen(false)
  }

  const alertLabel = (type: string) =>
    type.startsWith("threshold:") ? parameterLabel(type.slice("threshold:".length), t) : type.replace(/_/g, " ")

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-foreground">{t("common", "loading")}</p>
        </div>
      </div>
    )
  }

  const moduleView = () => {
    switch (selectedModule) {
      case "air_quality":
        return <AirQualityModule devices={deviceList.filter((d) => d.type === "weather")} />
      case "cctv":
        return <CCTVModule devices={deviceList.filter((d) => d.type === "camera")} />
      case "water_level":
        return <WaterLevelModule devices={deviceList.filter((d) => d.type === "water_level")} />
      case "maritime_security":
        return <MaritimeSecurityMonitor devices={deviceList.filter((d) => d.type === "camera")} />
      default:
        return <p className="p-8 text-muted-foreground">{t("common", "noData")}</p>
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {mapFullscreen && (
        <div className="fixed inset-0 z-[1200] bg-background flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
            <h2 className="text-base md:text-lg font-bold text-card-foreground">
              {t("dashboard", "deviceLocationMap")}
            </h2>
            <button
              onClick={() => setMapFullscreen(false)}
              title={t("dashboard", "exitFullscreen")}
              aria-label={t("dashboard", "exitFullscreen")}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md hover:bg-muted transition-colors text-sm text-muted-foreground hover:text-foreground"
            >
              <Minimize2 className="h-4 w-4" />
              <span className="hidden sm:inline">{t("dashboard", "exitFullscreen")}</span>
            </button>
          </div>
          <div className="flex-1">
            <MapComponent devices={mapDevices} />
          </div>
        </div>
      )}

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div
        className={`fixed md:static inset-y-0 left-0 z-50 w-80 bg-sidebar text-sidebar-foreground border-r border-sidebar-border overflow-y-auto transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div data-le-hoi="hieu" className="p-6 border-b border-sidebar-border flex items-center justify-between bg-primary">
          <div>
            <h1 className="text-2xl font-bold text-sidebar-primary">
              <span data-le-hoi="logo-chu" className="inline-block">{t("common", "webgis")}</span>
            </h1>
            <p className="text-sm mt-1 text-card">{t("common", "smartPortMonitor")}</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-2 rounded-lg text-sidebar-primary"
            aria-label={t("dashboard", "closeMenu")}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-6 bg-chart-2">
          <WarningPanel monitoringStatus={monitoringStatus} />

          <Card className="bg-orange-50 border-orange-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-orange-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                {t("dashboard", "environmentalAnomalies")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EnvironmentalAnomalyDetector devices={sensorDevices} />
            </CardContent>
          </Card>

          {alertDevices.length > 0 && (
            <div className="bg-red-900/20 border border-red-700 rounded-lg p-4">
              <h3 className="font-semibold text-red-400 mb-3 flex items-center gap-2">
                <span>
                  🚨 {t("dashboard", "devicesInAlert")} ({alertDevices.length})
                </span>
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {alertDevices.map((device) => (
                  <div key={device.id} className="text-xs bg-red-900/40 p-2 rounded border border-red-700/50">
                    <p className="font-semibold text-red-300">{device.name}</p>
                    <p className="text-red-400">
                      {device.alert_severity ? t("severity", device.alert_severity).toUpperCase() : ""}
                      {device.alert_type ? ` · ${alertLabel(device.alert_type)}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DeviceStatus devices={devices} />
          <MonitoringModules
            monitoringStatus={monitoringStatus}
            selectedModule={selectedModule}
            onSelectModule={selectModule}
          />
          {detectionsFailed && (
            <p role="alert" className="text-xs rounded-lg border border-red-300 bg-red-50 text-red-700 p-2">
              {t("security", "loadFailed")}
            </p>
          )}
          {detections.length > 0 && (
            <Card className="bg-red-900/20 border-red-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-red-300 flex items-center gap-2">
                  🚨 {t("dashboard", "maritimeSecurityAlerts")} ({detections.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1 max-h-32 overflow-y-auto">
                {detections.slice(0, 3).map((d) => (
                  <div key={d.id} className="bg-red-900/40 p-1.5 rounded border border-red-700/50">
                    <p className="text-red-300 font-semibold">{t("security", d.detection_type)}</p>
                    <p className="text-red-400">
                      {Number(d.confidence_score).toFixed(0)}% {t("security", "confidence")}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Link href="/spatial">
            <button className="w-full px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-semibold mb-3">
              🗺️ {t("dashboard", "gisSpace")}
            </button>
          </Link>
          <Link href="/reports">
            <button className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors my-0 mb-[17px]">
              📊 {t("dashboard", "statisticalReports")}
            </button>
          </Link>
          <Link href="/admin">
            <button className="w-full px-4 py-2 bg-orange-600 text-orange-foreground rounded-lg hover:bg-orange-700 transition-colors font-semibold">
              ⚙️ {t("dashboard", "adminPanel")}
            </button>
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden w-full">
        <div data-le-hoi="dau" className="bg-card border-b border-border px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 hover:bg-background rounded-lg transition-colors"
              aria-label={t("dashboard", "openMenu")}
            >
              {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <div>
              <h2 className="text-lg md:text-2xl font-bold text-card-foreground">
                {selectedModule === "overview"
                  ? t("dashboard", "portMonitoringSystem")
                  : moduleLabel(selectedModule, t)}
              </h2>
              <p className="text-xs md:text-sm text-muted-foreground hidden sm:block">
                {t("dashboard", "realTimeMonitoring")}
              </p>
            </div>
          </div>
          {/* Khoảng trống cho hình trang trí ngày lễ (public/le-hoi-rieng.js); không có lễ thì rỗng. */}
          <div data-le-hoi="cho-trong" aria-hidden="true" className="min-w-0 flex-1 self-stretch max-w-44" />
          <div className="flex items-center gap-2 md:gap-6">
            {selectedModule !== "overview" && (
              <button
                onClick={() => selectModule("overview")}
                className="px-3 py-1.5 rounded-md border border-border text-sm hover:bg-muted"
              >
                {t("dashboard", "overview")}
              </button>
            )}
            <p className="text-xs md:text-sm text-muted-foreground">
              {t("common", "lastUpdated")}: {lastSuccessText}
            </p>
            <LanguageSwitcher />
          </div>
        </div>

        {fetchFailed && (
          <p role="alert" className="border-b border-red-300 bg-red-50 text-red-700 text-sm px-4 md:px-8 py-2">
            {t("dashboard", devices || monitoringStatus ? "staleData" : "loadFailed")}{" "}
            {lastSuccess && `${t("common", "lastUpdated")}: ${lastSuccessText}`}
          </p>
        )}

        <div className="flex-1 overflow-auto">
          {selectedModule === "overview" ? (
            <div className="p-4 md:p-8 space-y-4 md:space-y-8">
              {/* Map Section */}
              <Card className={mapLarge ? "h-[82vh]" : "h-72 md:h-[28rem]"}>
                <CardHeader className="pb-2 md:pb-3 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base md:text-lg">{t("dashboard", "deviceLocationMap")}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Link
                      href="/spatial"
                      title={t("dashboard", "openGisPage")}
                      aria-label={t("dashboard", "openGisPage")}
                      className="flex items-center gap-1.5 px-2 py-2 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <MapIcon className="h-4 w-4" />
                      <span className="hidden md:inline text-sm">{t("dashboard", "gisPage")}</span>
                    </Link>
                    <button
                      onClick={() => setMapLarge((v) => !v)}
                      title={t("dashboard", mapLarge ? "shrinkMap" : "enlargeMap")}
                      aria-label={t("dashboard", mapLarge ? "shrinkMap" : "enlargeMap")}
                      className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                    >
                      {mapLarge ? <Shrink className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => setMapFullscreen(true)}
                      title={t("dashboard", "fullscreen")}
                      aria-label={t("dashboard", "fullscreen")}
                      className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  </div>
                </CardHeader>
                <CardContent className="h-[calc(100%-3.5rem)] p-0">
                  <div className="h-full rounded-lg overflow-hidden">
                    {!mapFullscreen && <MapComponent devices={mapDevices} />}
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                {monitoringStatus?.modules.map((module) => (
                  <Card
                    key={module.name}
                    className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => selectModule(module.name)}
                  >
                    <CardHeader>
                      <CardTitle className="text-lg capitalize">{moduleLabel(module.name, t)}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <p className="text-2xl font-bold text-green-600">{module.normal_count}</p>
                          <p className="text-xs text-muted-foreground">{t("sidebar", "normal")}</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-yellow-600">{module.warning_count}</p>
                          <p className="text-xs text-muted-foreground">{t("sidebar", "warning")}</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-red-600">{module.alarm_count}</p>
                          <p className="text-xs text-muted-foreground">{t("sidebar", "alarm")}</p>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-border">
                        <p className="text-sm text-muted-foreground">
                          {module.total_devices} {t("dashboard", "devicesTotal")}
                          {module.unconnected_count ? ` · ${module.unconnected_count} ${t("dashboard", "notConnected").toLowerCase()}` : ""}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card>
                <CardHeader className="pb-2 md:pb-3">
                  <CardTitle className="text-base md:text-lg">{t("dashboard", "systemStatistics")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-6">
                    <div className="text-center">
                      <div className="flex justify-center mb-2">
                        <CheckCircle className="h-8 w-8 text-green-600" />
                      </div>
                      <p className="text-2xl font-bold">{summary?.normal_count ?? "—"}</p>
                      <p className="text-sm text-muted-foreground">{t("sidebar", "normal")}</p>
                    </div>
                    <div className="text-center">
                      <div className="flex justify-center mb-2">
                        <AlertTriangle className="h-8 w-8 text-yellow-600" />
                      </div>
                      <p className="text-2xl font-bold">{summary?.warning_count ?? "—"}</p>
                      <p className="text-sm text-muted-foreground">{t("dashboard", "warnings")}</p>
                    </div>
                    <div className="text-center">
                      <div className="flex justify-center mb-2">
                        <AlertCircle className="h-8 w-8 text-red-600" />
                      </div>
                      <p className="text-2xl font-bold">{summary?.alarm_count ?? "—"}</p>
                      <p className="text-sm text-muted-foreground">{t("dashboard", "alarms")}</p>
                    </div>
                    <div className="text-center">
                      <div className="flex justify-center mb-2">
                        <Wifi className="h-8 w-8 text-primary" />
                      </div>
                      <p className="text-2xl font-bold">{summary?.total_devices ?? "—"}</p>
                      <p className="text-sm text-muted-foreground">{t("dashboard", "totalDevices")}</p>
                      {summary?.unconnected_count ? (
                        <p className="text-xs text-muted-foreground">
                          {summary.unconnected_count} {t("dashboard", "notConnected").toLowerCase()}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            moduleView()
          )}
        </div>
      </div>
    </div>
  )
}
