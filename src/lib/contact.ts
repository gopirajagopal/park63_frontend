import { useEffect, useState } from "react"
import { api, DEFAULT_CONTACT, type ContactInfo } from "@/lib/api"

/** The association's contact details, as entered by an admin. */
export function useContact() {
  const [contact, setContact] = useState<ContactInfo>(DEFAULT_CONTACT)
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")

  useEffect(() => {
    let active = true
    api.contact.get().then(
      (c) => {
        if (!active) return
        setContact(c)
        setState("ready")
      },
      () => active && setState("error")
    )
    return () => {
      active = false
    }
  }, [])

  return { contact, state }
}

export function phoneHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`
}
