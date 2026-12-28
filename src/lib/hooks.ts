import { useCallback, useEffect, useState } from "react"
import { errorMessage } from "@/lib/api"

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Shriram Park63` : "Shriram Park63 Flat Owners Welfare Association"
  }, [title])
}

/** Loads data for a page. `load` must be stable (module level or useCallback). */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    load().then(
      (d) => {
        if (!active) return
        setData(d)
        setError("")
      },
      (e) => active && setError(errorMessage(e))
    )
    return () => {
      active = false
    }
  }, [load, attempt])

  const reload = useCallback(() => {
    setError("")
    setAttempt((n) => n + 1)
  }, [])
  return { data, error, reload, loading: data === null && !error }
}
