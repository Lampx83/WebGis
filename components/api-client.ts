/** GET a JSON array; null means the request failed (network, HTTP status or unexpected body). */
export async function fetchArray<T>(url: string): Promise<T[] | null> {
  const data = await fetchJson(url)
  return Array.isArray(data) ? (data as T[]) : null
}

/** GET JSON; null means the request failed. */
export async function fetchJson(url: string): Promise<any | null> {
  try {
    const res = await fetch(url)
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}

/** The `{ error }` message of a failed response, or `fallback` with the status code. */
export async function apiError(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => null)
  return typeof data?.error === "string" && data.error ? data.error : `${fallback} (HTTP ${res.status})`
}
