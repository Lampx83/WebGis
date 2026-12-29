"use client"

import { usePathname } from "next/navigation"
import { useLayoutEffect } from "react"

/** Re-checks the holiday colours on client navigation, before the new page is painted. */
export function SeasonSync() {
  const path = usePathname()
  useLayoutEffect(() => {
    ;(window as unknown as { __season?: () => void }).__season?.()
  }, [path])
  return null
}
