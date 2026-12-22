"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { endOfDay, format, isValid, parse, startOfDay, subDays } from "date-fns"
import { useTranslation } from "@/lib/use-translation"

interface DateRangePickerProps {
  onDateRangeChange: (startDate: Date, endDate: Date) => void
}

const toInput = (date: Date) => format(date, "yyyy-MM-dd")
const fromInput = (value: string) => parse(value, "yyyy-MM-dd", new Date())

export function DateRangePicker({ onDateRangeChange }: DateRangePickerProps) {
  // Raw input strings: a date field is legitimately empty or half-typed while being edited.
  const [start, setStart] = useState(() => toInput(subDays(new Date(), 7)))
  const [end, setEnd] = useState(() => toInput(new Date()))
  const { t } = useTranslation()

  const startDate = fromInput(start)
  const endDate = fromInput(end)
  const valid = isValid(startDate) && isValid(endDate) && startDate.getFullYear() >= 1900 && startDate <= endDate

  const handlePreset = (days: number) => {
    const now = new Date()
    const from = subDays(now, days)
    setStart(toInput(from))
    setEnd(toInput(now))
    onDateRangeChange(startOfDay(from), endOfDay(now))
  }

  const handleApply = () => {
    if (valid) onDateRangeChange(startOfDay(startDate), endOfDay(endDate))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t("reports", "dateRange")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => handlePreset(7)}>
            {t("reports", "last7Days")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handlePreset(30)}>
            {t("reports", "last30Days")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handlePreset(90)}>
            {t("reports", "last90Days")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handlePreset(365)}>
            {t("reports", "last1Year")}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="report-start" className="text-sm font-medium">
              {t("reports", "startDate")}
            </label>
            <input
              id="report-start"
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="report-end" className="text-sm font-medium">
              {t("reports", "endDate")}
            </label>
            <input
              id="report-end"
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-lg"
            />
          </div>
        </div>

        {!valid && <p className="text-sm text-red-600">{t("reports", "invalidRange")}</p>}

        <Button onClick={handleApply} disabled={!valid} className="w-full">
          {t("reports", "apply")}
        </Button>
      </CardContent>
    </Card>
  )
}
