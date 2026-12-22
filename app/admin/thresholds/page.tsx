"use client"
import { ThresholdManager } from "@/components/threshold-manager"
import { ThresholdAlerts } from "@/components/threshold-alerts"
import { useTranslation } from "@/lib/use-translation"

export default function ThresholdsPage() {
  const { t } = useTranslation()

  return (
    <div className="space-y-6 md:p-6">
      <div>
        <h1 className="text-3xl font-bold">{t("thresholds", "thresholdSettings")}</h1>
        <p className="text-muted-foreground mt-2">{t("thresholds", "configureAlerts")}</p>
      </div>

      <ThresholdManager />

      <ThresholdAlerts />
    </div>
  )
}
