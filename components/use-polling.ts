"use client"

import { useEffect, useRef } from "react"

/**
 * Run `task` now and then every `intervalMs`; restarts when `key` changes.
 * `isCancelled()` turns true once the run is obsolete, so late responses can be dropped.
 */
export function usePolling(task: (isCancelled: () => boolean) => void | Promise<void>, intervalMs: number, key = "") {
  const taskRef = useRef(task)
  useEffect(() => {
    taskRef.current = task
  })

  useEffect(() => {
    let cancelled = false
    const run = () => taskRef.current(() => cancelled)
    run()
    const timer = setInterval(run, intervalMs)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [intervalMs, key])
}
