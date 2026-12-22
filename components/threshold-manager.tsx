"use client"

import type React from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Trash2, Edit2, Plus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useTranslation } from "@/lib/use-translation"
import { apiError, fetchArray } from "./api-client"
import { parameterLabel, parameterUnit, parametersForDeviceType } from "./parameters"

interface Threshold {
  id: number
  device_id: number
  parameter_type: string
  warning_threshold: number
  alert_threshold: number
  comparison_operator: string
  enabled: boolean
  description: string | null
}

interface Device {
  id: number
  name: string
  type: string
}

interface FormState {
  id: number | null // null = creating
  parameter_type: string
  warning_threshold: string
  alert_threshold: string
  comparison_operator: string
  enabled: boolean
  description: string
}

const OPERATORS = [
  { value: ">", label: "greaterThan" },
  { value: "<", label: "lessThan" },
  { value: ">=", label: "greaterOrEqual" },
  { value: "<=", label: "lessOrEqual" },
]

const FIELD = "w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"

export function ThresholdManager() {
  const { t } = useTranslation()
  const [devices, setDevices] = useState<Device[] | null>(null)
  const [devicesFailed, setDevicesFailed] = useState(false)
  const [selectedDevice, setSelectedDevice] = useState<string>("")
  // Tagged with the device so switching devices never shows the previous list.
  const [list, setList] = useState<{ deviceId: string; items: Threshold[] | null } | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    ;(async () => {
      const data = await fetchArray<Device>("/api/devices")
      if (!data) {
        setDevicesFailed(true)
        return
      }
      setDevices(data)
      if (data.length > 0) setSelectedDevice(data[0].id.toString())
    })()
  }, [])

  const latestRequest = useRef(0)
  const loadThresholds = useCallback(async (deviceId: string) => {
    const request = ++latestRequest.current
    const items = await fetchArray<Threshold>(`/api/thresholds?device_id=${deviceId}`)
    // A slow answer for a previously selected device must not replace the current list.
    if (request === latestRequest.current) setList({ deviceId, items })
  }, [])

  useEffect(() => {
    if (selectedDevice) loadThresholds(selectedDevice)
  }, [selectedDevice, loadThresholds])

  const device = devices?.find((d) => d.id.toString() === selectedDevice)
  const parameters = parametersForDeviceType(device?.type ?? "")
  const current = list && list.deviceId === selectedDevice ? list : null
  const thresholds = current?.items ?? []

  const openCreate = () => {
    setError("")
    setForm({
      id: null,
      parameter_type: parameters[0],
      warning_threshold: "",
      alert_threshold: "",
      comparison_operator: ">",
      enabled: true,
      description: "",
    })
  }

  const openEdit = (threshold: Threshold) => {
    setError("")
    setForm({
      id: threshold.id,
      parameter_type: threshold.parameter_type,
      warning_threshold: String(threshold.warning_threshold),
      alert_threshold: String(threshold.alert_threshold),
      comparison_operator: threshold.comparison_operator,
      enabled: threshold.enabled,
      description: threshold.description ?? "",
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    const warning = Number(form.warning_threshold)
    const alert = Number(form.alert_threshold)
    if (!form.warning_threshold.trim() || !form.alert_threshold.trim() || !Number.isFinite(warning + alert)) {
      setError(t("thresholds", "invalidNumber"))
      return
    }

    const values = {
      warning_threshold: warning,
      alert_threshold: alert,
      comparison_operator: form.comparison_operator,
      description: form.description,
    }

    setSaving(true)
    setError("")
    try {
      const res = await fetch(form.id === null ? "/api/thresholds" : `/api/thresholds/${form.id}`, {
        method: form.id === null ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          form.id === null
            ? { ...values, device_id: Number(selectedDevice), parameter_type: form.parameter_type }
            : { ...values, enabled: form.enabled },
        ),
      })
      if (!res.ok) {
        setError(await apiError(res, t("thresholds", "saveFailed")))
        return
      }
      setForm(null)
      await loadThresholds(selectedDevice)
    } catch {
      setError(t("common", "serverUnreachable"))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm(t("thresholds", "confirmDelete"))) return
    setError("")
    try {
      const res = await fetch(`/api/thresholds/${id}`, { method: "DELETE" })
      if (!res.ok) {
        setError(await apiError(res, t("thresholds", "deleteFailed")))
        return
      }
      if (form?.id === id) setForm(null)
      await loadThresholds(selectedDevice)
    } catch {
      setError(t("common", "serverUnreachable"))
    }
  }

  if (devicesFailed) {
    return (
      <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
        {t("common", "loadFailed")}
      </p>
    )
  }

  if (!devices) {
    return <div className="p-4">{t("common", "loadingEllipsis")}</div>
  }

  if (devices.length === 0) {
    return <div className="p-4 text-muted-foreground">{t("admin", "noDevices")}</div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("thresholds", "thresholdSettings")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label htmlFor="threshold-device" className="block text-sm font-medium mb-2">
            {t("thresholds", "selectDevice")}
          </label>
          <select
            id="threshold-device"
            value={selectedDevice}
            onChange={(e) => {
              setSelectedDevice(e.target.value)
              setForm(null)
              setError("")
            }}
            className="w-full px-3 py-2 border border-input rounded-md bg-background"
          >
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {parameters.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("thresholds", "noParameters")}</p>
        ) : (
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" /> {t("thresholds", "addThreshold")}
          </Button>
        )}

        {form && (
          <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border p-4">
            <p className="font-semibold">{t("thresholds", form.id === null ? "addThreshold" : "editThreshold")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-sm font-medium">
                {t("thresholds", "parameter")}
                <select
                  value={form.parameter_type}
                  onChange={(e) => setForm({ ...form, parameter_type: e.target.value })}
                  disabled={form.id !== null}
                  className={`${FIELD} disabled:opacity-60`}
                >
                  {(form.id === null ? parameters : [form.parameter_type]).map((p) => (
                    <option key={p} value={p}>
                      {parameterLabel(p, t)}
                      {parameterUnit(p) && ` (${parameterUnit(p)})`}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                {t("thresholds", "operator")}
                <select
                  value={form.comparison_operator}
                  onChange={(e) => setForm({ ...form, comparison_operator: e.target.value })}
                  className={FIELD}
                >
                  {OPERATORS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {t("thresholds", o.label)} ({o.value})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                {t("thresholds", "warningThreshold")}
                <input
                  type="number"
                  step="any"
                  required
                  value={form.warning_threshold}
                  onChange={(e) => setForm({ ...form, warning_threshold: e.target.value })}
                  className={FIELD}
                />
              </label>
              <label className="text-sm font-medium">
                {t("thresholds", "alertThreshold")}
                <input
                  type="number"
                  step="any"
                  required
                  value={form.alert_threshold}
                  onChange={(e) => setForm({ ...form, alert_threshold: e.target.value })}
                  className={FIELD}
                />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {t("thresholds", "description")}
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={FIELD}
                />
              </label>
              {form.id !== null && (
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={form.enabled}
                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  />
                  {t("thresholds", "enabled")}
                </label>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {t("admin", "save")}
              </Button>
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                {t("admin", "cancel")}
              </Button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {!current ? (
            <p className="text-sm text-muted-foreground">{selectedDevice ? t("common", "loadingEllipsis") : "—"}</p>
          ) : !current.items ? (
            <p role="alert" className="text-sm text-red-600">
              {t("common", "loadFailed")}
            </p>
          ) : thresholds.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("thresholds", "noThresholds")}</p>
          ) : (
            thresholds.map((threshold) => (
              <div key={threshold.id} className="flex items-center justify-between gap-2 p-3 bg-card rounded-lg border">
                <div className="flex-1 min-w-0">
                  <p className="font-medium">
                    {parameterLabel(threshold.parameter_type, t)}
                    {!threshold.enabled && (
                      <span className="ml-2 text-xs rounded-full bg-gray-200 text-gray-600 px-2 py-0.5">
                        {t("thresholds", "disabled")}
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("thresholds", "warningThreshold")}: {threshold.comparison_operator} {threshold.warning_threshold}{" "}
                    {parameterUnit(threshold.parameter_type)} · {t("thresholds", "alertThreshold")}:{" "}
                    {threshold.comparison_operator} {threshold.alert_threshold}{" "}
                    {parameterUnit(threshold.parameter_type)}
                  </p>
                  {threshold.description && <p className="text-xs text-muted-foreground">{threshold.description}</p>}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(threshold)}
                    className="p-2 hover:bg-muted rounded"
                    title={t("thresholds", "editThreshold")}
                    aria-label={t("thresholds", "editThreshold")}
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(threshold.id)}
                    className="p-2 hover:bg-muted rounded"
                    title={t("thresholds", "deleteThreshold")}
                    aria-label={t("thresholds", "deleteThreshold")}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
