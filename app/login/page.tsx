"use client"

import type React from "react"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { MapPin, LogIn } from "lucide-react"

/** Only follow `?from=` when it is a path on this site (no open redirect, no javascript: URL). */
function safeRedirectTarget(from: string | null): string {
  if (!from?.startsWith("/")) return "/admin"
  try {
    // The URL parser normalises "//host", "/\\host" and embedded tabs, so compare the resolved origin.
    const url = new URL(from, window.location.origin)
    return url.origin === window.location.origin ? url.href : "/admin"
  } catch {
    return "/admin"
  }
}

export default function LoginPage() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại")
        return
      }
      const params = new URLSearchParams(window.location.search)
      window.location.href = safeRedirectTarget(params.get("from"))
    } catch {
      setError("Không kết nối được máy chủ")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <Card className="w-full max-w-sm" data-le-hoi="khung">
        <CardHeader className="text-center space-y-2">
          <div data-le-hoi="logo" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white">
            <MapPin className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">WebGIS Quản lý Cảng biển</CardTitle>
          <p className="text-sm text-slate-500">Đăng nhập để tiếp tục</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">Tên đăng nhập</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Mật khẩu</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              <LogIn className="h-4 w-4 mr-2" />
              {loading ? "Đang đăng nhập…" : "Đăng nhập"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
