"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { DateRangePicker } from "@/components/reports/date-range-picker"
import { AirQualityReport } from "@/components/reports/air-quality-report"
import { WaterLevelReport } from "@/components/reports/water-level-report"
import { endOfDay, startOfDay, subDays } from "date-fns"
import Link from "next/link"
import { useTranslation } from "@/lib/use-translation"
import { apiError, fetchArray } from "@/components/api-client"

interface Device {
  id: number
  name: string
  type: string
}

export default function ReportsPage() {
  const [startDate, setStartDate] = useState(() => startOfDay(subDays(new Date(), 7)))
  const [endDate, setEndDate] = useState(() => endOfDay(new Date()))
  const [tab, setTab] = useState("air-quality")
  const [devices, setDevices] = useState<Device[] | null>(null)
  const [devicesFailed, setDevicesFailed] = useState(false)
  const [chosen, setChosen] = useState<Record<string, number>>({})
  const [cleanupResult, setCleanupResult] = useState<any>(null)
  const [runningCleanup, setRunningCleanup] = useState(false)
  const { t } = useTranslation()

  const handleDateRangeChange = (start: Date, end: Date) => {
    setStartDate(start)
    setEndDate(end)
  }

  useEffect(() => {
    ;(async () => {
      const data = await fetchArray<Device>("/api/devices")
      if (data) setDevices(data)
      else setDevicesFailed(true)
    })()
  }, [])

  // Each report tab lists only the devices that produce its readings.
  const deviceType = tab === "water-level" ? "water_level" : "weather"
  const stationsOf = (type: string) => devices?.filter((d) => d.type === type) ?? []
  const selectedOf = (type: string) => {
    const list = stationsOf(type)
    return (list.find((d) => d.id === chosen[type]) ?? list[0])?.id ?? null
  }
  const airDevice = selectedOf("weather")
  const waterDevice = selectedOf("water_level")

  const noStation = (
    <p className="text-center py-8 text-muted-foreground">
      {devicesFailed
        ? t("common", "loadFailed")
        : devices
          ? t("common", "noData")
          : t("reports", "loadingData")}
    </p>
  )

  const handleRunCleanup = async () => {
    if (!window.confirm(t("reports", "confirmCleanup"))) return
    setRunningCleanup(true)
    try {
      const response = await fetch("/api/data-retention/cleanup", { method: "POST" })
      if (response.status === 401 || response.status === 403) {
        setCleanupResult({ error: t("reports", "cleanupForbidden") })
      } else if (!response.ok) {
        setCleanupResult({ error: await apiError(response, t("reports", "cleanupFailed")) })
      } else {
        setCleanupResult(await response.json())
      }
    } catch (error) {
      console.error("Error running cleanup:", error)
      setCleanupResult({ error: t("reports", "cleanupFailed") })
    } finally {
      setRunningCleanup(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div data-le-hoi="dau" className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-foreground">{t("reports", "statisticalReports")}</h1>
            <p className="text-muted-foreground mt-2">{t("reports", "historicalDataAnalysis1YearRetention")}</p>
          </div>
          {/* Khoảng trống cho hình trang trí ngày lễ (public/le-hoi-rieng.js); không có lễ thì rỗng. */}
          <div data-le-hoi="cho-trong" aria-hidden="true" className="min-w-0 flex-1 self-stretch max-w-44" />
          <Link href="/">
            <Button variant="outline">{t("reports", "backToDashboard")}</Button>
          </Link>
        </div>

        {/* Date Range Picker */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="lg:col-span-3">
            <DateRangePicker onDateRangeChange={handleDateRangeChange} />
          </div>

          {tab !== "retention" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("reports", "selectDevice")}</CardTitle>
              </CardHeader>
              <CardContent>
                <select
                  aria-label={t("reports", "selectDevice")}
                  value={selectedOf(deviceType) ?? ""}
                  onChange={(e) => setChosen({ ...chosen, [deviceType]: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-input rounded-lg"
                >
                  {stationsOf(deviceType).length === 0 && <option value="">—</option>}
                  {stationsOf(deviceType).map((device) => (
                    <option key={device.id} value={device.id}>
                      {device.name}
                    </option>
                  ))}
                </select>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Reports */}
        <Tabs value={tab} onValueChange={setTab} className="mb-8">
          <TabsList className="grid w-full grid-cols-3 h-auto">
            <TabsTrigger value="air-quality" className="whitespace-normal">{t("reports", "airQuality")}</TabsTrigger>
            <TabsTrigger value="water-level" className="whitespace-normal">{t("reports", "waterLevel")}</TabsTrigger>
            <TabsTrigger value="retention" className="whitespace-normal">{t("reports", "dataRetention")}</TabsTrigger>
          </TabsList>

          <TabsContent value="air-quality" className="mt-6">
            {airDevice === null ? (
              noStation
            ) : (
              <AirQualityReport deviceId={airDevice} startDate={startDate} endDate={endDate} />
            )}
          </TabsContent>

          <TabsContent value="water-level" className="mt-6">
            {waterDevice === null ? (
              noStation
            ) : (
              <WaterLevelReport deviceId={waterDevice} startDate={startDate} endDate={endDate} />
            )}
          </TabsContent>

          <TabsContent value="retention" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>{t("reports", "dataRetentionPolicy")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">{t("reports", "detailedData")}</p>
                    <p className="text-2xl font-bold">{t("reports", "days30")}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{t("reports", "hourlyAggregation")}</p>
                    <p className="text-2xl font-bold">{t("reports", "year1")}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{t("reports", "monthlyAggregation")}</p>
                    <p className="text-2xl font-bold">{t("reports", "forever")}</p>
                  </div>
                </div>

                <Button onClick={handleRunCleanup} disabled={runningCleanup} className="w-full">
                  {runningCleanup ? t("reports", "runningCleanup") : t("reports", "runDataCleanupNow")}
                </Button>

                {cleanupResult && (
                  <Card>
                    <CardContent className="pt-6">
                      {cleanupResult.error ? (
                        <p className="text-red-600">{cleanupResult.error}</p>
                      ) : (
                        <div className="space-y-2 text-sm">
                          <p className="font-semibold">{t("reports", "cleanupResults")}</p>
                          <p>
                            {t("reports", "environmentalDeleted")}: {cleanupResult.results?.environmental_readings_deleted}
                          </p>
                          <p>
                            {t("reports", "waterDeleted")}: {cleanupResult.results?.water_level_readings_deleted}
                          </p>
                          <p>
                            {t("reports", "cameraDeleted")}: {cleanupResult.results?.camera_events_deleted}
                          </p>
                          <p>
                            {t("reports", "hourlyDeleted")}: {cleanupResult.results?.readings_hourly_deleted}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
