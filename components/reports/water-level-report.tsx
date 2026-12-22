"use client"

import { useTranslation } from "@/lib/use-translation"
import { TrendReport, type ReportProps } from "./trend-report"

export function WaterLevelReport(props: ReportProps) {
  const { t } = useTranslation()

  return (
    <TrendReport
      {...props}
      moduleType="water_level"
      unit="m"
      statisticsTitle={t("reports", "waterLevelStatistics")}
      trendTitle={t("reports", "waterLevelTrend")}
      seriesNames={{
        avg: t("reports", "averageLevelM"),
        min: t("reports", "minLevelM"),
        max: t("reports", "maxLevelM"),
      }}
    />
  )
}
