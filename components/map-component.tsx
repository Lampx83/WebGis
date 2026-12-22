"use client"

import { useEffect, useState } from "react"
import L from "leaflet"
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, LayersControl, useMap } from "react-leaflet"
import { useTranslation } from "@/lib/use-translation"
import { escapeHtml } from "@/lib/gis"
import { parameterLabel } from "./parameters"

interface Device {
  id: number
  device_id: string
  name: string
  type: "weather" | "camera" | "water_level"
  latitude: number
  longitude: number
  status: "online" | "offline" | "error"
  battery_level: number
  last_signal_time?: string
  has_alert?: boolean
  alert_type?: string
  alert_severity?: string | null
}

interface GisLayerMeta {
  name: string
  slug: string
  file: string
  geometry: string
  count: number
  color: string
}

// Recalculate the Leaflet viewport whenever its container changes size
// (resize / enlarge / fullscreen toggles), otherwise tiles render greyed out.
function InvalidateOnResize() {
  const map = useMap()
  useEffect(() => {
    const container = map.getContainer()
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(container)
    return () => ro.disconnect()
  }, [map])
  return null
}

// Default marker images are served by this app (copied from leaflet/dist/images).
L.Marker.prototype.options.icon = L.icon({
  iconUrl: "/leaflet/marker-icon.png",
  iconRetinaUrl: "/leaflet/marker-icon-2x.png",
  shadowUrl: "/leaflet/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

// White glyphs drawn inside the 32x32 pin.
const GLYPHS: Record<string, string> = {
  weather: '<path d="M12 16h8.5a3 3 0 0 0 .3-6A5 5 0 0 0 11.4 11a2.6 2.6 0 0 0 .6 5z" fill="#fff"/>',
  camera: '<rect x="9" y="9" width="10" height="8" rx="1.5" fill="#fff"/><path d="M19 12l4-2.5v7L19 14z" fill="#fff"/>',
  water_level: '<path d="M16 6c3 3.6 4.8 6.2 4.8 8.4a4.8 4.8 0 0 1-9.6 0C11.2 12.2 13 9.6 16 6z" fill="#fff"/>',
  alert: '<path d="M16 7v7" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="18.5" r="1.8" fill="#fff"/>',
}

const TYPE_COLORS: Record<string, string> = { weather: "#0284c7", camera: "#7c3aed", water_level: "#0f766e" }

function deviceIcon(device: Device): L.DivIcon {
  let color = TYPE_COLORS[device.type] ?? "#475569"
  let glyph = GLYPHS[device.type] ?? '<circle cx="16" cy="12" r="4" fill="#fff"/>'

  if (device.has_alert) {
    // The API reports alert severity as high/medium/low; "alarm" is accepted too.
    color = device.alert_severity === "high" || device.alert_severity === "alarm" ? "#dc2626" : "#d97706"
    glyph = GLYPHS.alert
  } else if (device.status === "offline") {
    color = "#6b7280"
  } else if (device.status === "error") {
    color = "#dc2626"
  }

  const size = device.has_alert ? 40 : 32
  return L.divIcon({
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32"><path d="M16 31S4 20 4 12.5a12 12 0 0 1 24 0C28 20 16 31 16 31z" fill="${color}" stroke="#fff" stroke-width="1.5"/>${glyph}</svg>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    // A custom class replaces Leaflet's default white box.
    className: device.has_alert ? "device-marker alert-marker" : "device-marker",
  })
}

function MapContent({ devices }: { devices: Device[] }) {
  const { t } = useTranslation()

  const alertLabel = (type: string) =>
    type.startsWith("threshold:") ? parameterLabel(type.slice("threshold:".length), t) : type.replace(/_/g, " ")

  return (
    <>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      {devices.map((device) => (
        <Marker
          key={device.id}
          position={[device.latitude, device.longitude]}
          icon={deviceIcon(device)}
          title={device.name}
        >
          <Popup>
            <div className="text-sm space-y-1">
              <p className="font-semibold">{device.name}</p>
              <p className="text-xs">
                {t("admin", "type")}: {t("deviceTypes", device.type)}
              </p>
              <p className="text-xs">
                {t("admin", "status")}: {t("sidebar", device.status)}
              </p>
              <p className="text-xs">
                {t("admin", "battery")}: {device.battery_level}%
              </p>
              {device.has_alert && (
                <p className="text-xs font-semibold text-red-600">
                  🚨 {device.alert_type ? alertLabel(device.alert_type) : ""}
                  {device.alert_severity ? ` (${t("severity", device.alert_severity)})` : ""}
                </p>
              )}
            </div>
          </Popup>
        </Marker>
      ))}
    </>
  )
}

// Loads GIS overlay layers described by /gis/manifest.json (produced by
// scripts/gdb_to_geojson.sh) and renders each as a toggleable GeoJSON overlay.
// On first load it fits the map to the combined extent of the GIS data so the
// (temporary) sample dataset is always visible regardless of the default center.
function GisOverlays() {
  const map = useMap()
  const [layers, setLayers] = useState<Array<GisLayerMeta & { data: any }>>([])
  const [fitted, setFitted] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch("/gis/manifest.json", { cache: "no-store" })
        if (!res.ok) return
        const meta: GisLayerMeta[] = await res.json()
        const loaded = await Promise.all(
          meta.map(async (m) => {
            try {
              const r = await fetch(m.file, { cache: "no-store" })
              return r.ok ? { ...m, data: await r.json() } : null
            } catch {
              return null
            }
          }),
        )
        if (!cancelled) setLayers(loaded.filter(Boolean) as Array<GisLayerMeta & { data: any }>)
      } catch {
        /* no GIS data — map still works with device markers only */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (fitted || layers.length === 0) return
    try {
      // Prefer fitting to the detailed park layers; a city/ward boundary would
      // otherwise zoom the map out and hide the interesting detail.
      const focus = layers.filter((l) => !/city|ward/i.test(l.name))
      const source = focus.length > 0 ? focus : layers
      const group = L.featureGroup(source.map((l) => L.geoJSON(l.data)))
      const bounds = group.getBounds()
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [24, 24] })
        setFitted(true)
      }
    } catch {
      /* ignore invalid geometries */
    }
  }, [layers, fitted, map])

  if (layers.length === 0) return null

  return (
    // An always-open list would cover a small map (phones, the dashboard card).
    <LayersControl position="topright" collapsed={map.getSize().x < 1000 || map.getSize().y < 500}>
      {layers.map((l) => {
        const isPoint = /point/i.test(l.geometry)
        // Administrative boundaries render as outlines only; area layers get fill.
        const isBoundary = /boundary/i.test(l.name)
        return (
          <LayersControl.Overlay key={l.slug} name={`${escapeHtml(l.name)} (${Number(l.count)})`} checked>
            <GeoJSON
              data={l.data}
              style={() => ({
                color: l.color,
                weight: isBoundary ? 3 : 1.5,
                fillColor: l.color,
                fillOpacity: isBoundary ? 0 : 0.35,
                dashArray: isBoundary ? "6 4" : undefined,
              })}
              pointToLayer={
                isPoint
                  ? (_f, latlng) =>
                      L.circleMarker(latlng, {
                        radius: 5,
                        color: l.color,
                        fillColor: l.color,
                        fillOpacity: 0.8,
                        weight: 1,
                      })
                  : undefined
              }
              onEachFeature={(feature, layer) => {
                const props = (feature?.properties as Record<string, unknown>) || {}
                const rows = Object.entries(props)
                  .filter(([, v]) => v !== null && v !== "")
                  .slice(0, 12)
                  .map(([k, v]) => `<div><b>${escapeHtml(k)}:</b> ${escapeHtml(v)}</div>`)
                  .join("")
                layer.bindPopup(
                  `<div class="text-xs"><div class="font-semibold mb-1">${escapeHtml(l.name)}</div>${rows || "<i>no attributes</i>"}</div>`,
                )
              }}
            />
          </LayersControl.Overlay>
        )
      })}
    </LayersControl>
  )
}

export function MapComponent({ devices }: { devices: Device[] }) {
  return (
    <MapContainer
      center={[20.8449, 106.6881]}
      zoom={15}
      style={{ height: "100%", width: "100%", zIndex: 10 }}
      className="z-10"
    >
      <MapContent devices={devices} />
      <GisOverlays />
      <InvalidateOnResize />
    </MapContainer>
  )
}
