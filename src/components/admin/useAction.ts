import { useState } from "react"
import { errorMessage } from "@/lib/api"

/** Runs a save or delete, keeping track of progress and showing any failure. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError("")
    try {
      await action()
      return true
    } catch (e) {
      setError(errorMessage(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, run, clearError: () => setError("") }
}
