import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { LanguageProvider } from "@/lib/language-context"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "WEBGIS - Smart Port Monitor",
  description: "Real-time IoT monitoring system for port operations",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi">
      <body className={`font-sans antialiased`}>
        <LanguageProvider>{children}</LanguageProvider>
        {/* Trang trí ngày lễ: tự bật, tự tắt theo lịch; bỏ qua khu quản trị. Bộ hình riêng phải nạp trước le-hoi.js. */}
        <script src="/le-hoi-rieng.js" defer />
        <script src="/le-hoi.js" defer data-skip="^/admin" />
      </body>
    </html>
  )
}
