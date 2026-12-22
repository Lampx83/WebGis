"use client"

import { useTranslation } from "@/lib/use-translation"
import { TrendReport, type ReportProps } from "./trend-report"

export function AirQualityReport(props: ReportProps) {
  const { t } = useTranslation()

  return (
    <TrendReport
      {...props}
      moduleType="environmental"
      readingType="aqi"
      statisticsTitle={t("reports", "airQualityStatistics")}
      trendTitle={t("reports", "airQualityIndexTrend")}
      seriesNames={{ avg: t("reports", "averageAqi"), min: t("reports", "minAqi"), max: t("reports", "maxAqi") }}
    />
  )
}
