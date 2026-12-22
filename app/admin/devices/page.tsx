"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useTranslation } from "@/lib/use-translation"
import { Trash2, Edit2, Plus } from "lucide-react"
import { apiError } from "@/components/api-client"

interface Device {
  id: number
  device_id: string
  name: string
  type: "weather" | "camera" | "water_level"
  latitude: number
  longitude: number
  status: "online" | "offline" | "error"
  last_signal_time: string
  battery_level: number
}

const emptyForm = { device_id: "", name: "", type: "weather", latitude: "", longitude: "", battery_level: "" }

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState({ ...emptyForm })
  const [formError, setFormError] = useState("")
  const [pageError, setPageError] = useState("")
  const [saving, setSaving] = useState(false)
  const { t } = useTranslation()

  useEffect(() => {
    fetchDevices()
  }, [])

  const fetchDevices = async () => {
    try {
      const response = await fetch("/api/devices")
      if (!response.ok) {
        setPageError(await apiError(response, t("common", "loadFailed")))
        return
      }
      const data = await response.json()
      if (Array.isArray(data)) setDevices(data)
    } catch (error) {
      console.error("Failed to fetch devices:", error)
      setPageError(t("common", "serverUnreachable"))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError("")
    setSaving(true)
    const fields = {
      name: formData.name.trim(),
      type: formData.type,
      latitude: Number(formData.latitude),
      longitude: Number(formData.longitude),
    }
    try {
      const response = await fetch(editingId ? `/api/devices/${editingId}` : "/api/devices", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingId
            ? fields
            : {
                ...fields,
                device_id: formData.device_id.trim(),
                ...(formData.battery_level !== "" ? { battery_level: Number(formData.battery_level) } : {}),
              },
        ),
      })
      if (!response.ok) {
        setFormError(await apiError(response, t("admin", "saveFailed")))
        return
      }
      setShowForm(false)
      setEditingId(null)
      setFormData({ ...emptyForm })
      setPageError("")
      fetchDevices()
    } catch (error) {
      console.error("Failed to save device:", error)
      setFormError(t("common", "serverUnreachable"))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (device: Device) => {
    if (!confirm(`${device.name} (${device.device_id})\n\n${t("admin", "confirmDelete")}`)) return
    setPageError("")
    try {
      const response = await fetch(`/api/devices/${device.id}`, { method: "DELETE" })
      if (!response.ok) {
        setPageError(await apiError(response, t("admin", "deleteFailed")))
        return
      }
      if (editingId === device.id) {
        setShowForm(false)
        setEditingId(null)
      }
      fetchDevices()
    } catch (error) {
      console.error("Failed to delete device:", error)
      setPageError(t("common", "serverUnreachable"))
    }
  }

  const handleEdit = (device: Device) => {
    setFormData({
      ...emptyForm,
      device_id: device.device_id,
      name: device.name,
      type: device.type,
      latitude: String(device.latitude),
      longitude: String(device.longitude),
    })
    setFormError("")
    setEditingId(device.id)
    setShowForm(true)
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">{t("admin", "deviceManagement")}</h2>
          <p className="text-muted-foreground mt-2">{t("admin", "manageIotDevices")}</p>
        </div>
        <button
          onClick={() => {
            setEditingId(null)
            setFormData({ ...emptyForm })
            setFormError("")
            setShowForm(true)
          }}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          {t("admin", "addNewDevice")}
        </button>
      </div>

      {pageError && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {pageError}
        </p>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? t("admin", "editDevice") : t("admin", "addNewDevice")}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </p>
              )}
              <div>
                <label className="text-sm font-medium">{t("admin", "deviceId")}</label>
                <input
                  type="text"
                  value={formData.device_id}
                  onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-input rounded-lg bg-background disabled:opacity-60"
                  placeholder="WEATHER_003"
                  required
                  disabled={!!editingId}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t("admin", "deviceName")}</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-input rounded-lg bg-background"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t("admin", "deviceType")}</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-input rounded-lg bg-background"
                >
                  <option value="weather">{t("admin", "weatherStation")}</option>
                  <option value="camera">{t("admin", "cctvCamera")}</option>
                  <option value="water_level">{t("admin", "waterLevelSensor")}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">{t("admin", "latitude")}</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-input rounded-lg bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">{t("admin", "longitude")}</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-input rounded-lg bg-background"
                    required
                  />
                </div>
              </div>
              {!editingId && (
                <div>
                  <label className="text-sm font-medium">{t("admin", "battery")} (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={formData.battery_level}
                    onChange={(e) => setFormData({ ...formData, battery_level: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-input rounded-lg bg-background"
                  />
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-60"
                >
                  {t("admin", "save")}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-input rounded-lg hover:bg-muted"
                >
                  {t("admin", "cancel")}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {t("admin", "deviceList")} ({devices.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "deviceId")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "deviceName")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "deviceType")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "status")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "battery")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "lastSignal")}</th>
                  <th className="text-left py-3 px-4 font-semibold">{t("admin", "actions")}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-4 px-4 text-center text-muted-foreground">
                      {t("common", "loadingEllipsis")}
                    </td>
                  </tr>
                ) : devices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-4 px-4 text-center text-muted-foreground">
                      {t("admin", "noDevices")}
                    </td>
                  </tr>
                ) : (
                  devices.map((device) => (
                    <tr key={device.id} className="border-b border-border hover:bg-muted/50">
                      <td className="py-3 px-4 font-mono text-xs">{device.device_id}</td>
                      <td className="py-3 px-4">{device.name}</td>
                      <td className="py-3 px-4">{t("deviceTypes", device.type)}</td>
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
                      <td className="py-3 px-4 flex gap-2">
                        <button
                          onClick={() => handleEdit(device)}
                          className="p-2 hover:bg-muted rounded"
                          title={t("admin", "editDevice")}
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(device)}
                          className="p-2 hover:bg-red-100 dark:hover:bg-red-900 rounded text-red-600"
                          title={t("admin", "deleteDevice")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
