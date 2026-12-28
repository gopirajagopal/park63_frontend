import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Auth,
} from "firebase/auth"
import { useEffect, useState } from "react"
import { api, errorMessage, setActor } from "@/lib/api"
import { getFirebaseApp, USE_EMULATORS } from "@/lib/firebase"

let authPromise: Promise<Auth> | null = null

function getAuthClient() {
  authPromise ??= getFirebaseApp()
    .then((app) => {
      const auth = getAuth(app)
      if (USE_EMULATORS) {
        connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true })
      }
      return auth
    })
    .catch((e) => {
      authPromise = null
      throw e
    })
  return authPromise
}

export async function signIn() {
  const auth = await getAuthClient()
  if (USE_EMULATORS) {
    // Local development has no real Google accounts, so ask for a test one.
    const email = window.prompt("Test account email", "admin@example.com")
    if (!email) return
    const token = JSON.stringify({ sub: email, email, email_verified: true })
    await signInWithCredential(auth, GoogleAuthProvider.credential(token))
    return
  }
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: "select_account" })
  await signInWithPopup(auth, provider)
}

export async function logOut() {
  await signOut(await getAuthClient())
}

export type Access =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "refused"; email: string }
  | { status: "error"; message: string }
  | { status: "allowed"; email: string }

/** Whether the signed-in person is an admin. */
export const useAdmin = () => useAccess(api.admins.has)

/** Whether the signed-in person may see private documents. Admins always may. */
export const useReader = () => useAccess(canRead)
const canRead = async (email: string) =>
  (await api.readers.has(email)) || (await api.admins.has(email))

/** Follows the Google sign-in. `check` must be stable. The database rules decide in the end. */
function useAccess(check: (email: string) => Promise<boolean>): Access {
  const [state, setState] = useState<Access>({ status: "loading" })

  useEffect(() => {
    let active = true
    let unsubscribe = () => {}
    const update = (next: Access) => active && setState(next)
    const fail = (e: unknown) => update({ status: "error", message: errorMessage(e) })

    getAuthClient()
      .then((auth) => {
        if (!active) return
        unsubscribe = onAuthStateChanged(auth, (user) => {
          if (!user?.email) return update({ status: "signed-out" })
          const email = user.email.toLowerCase()
          update({ status: "loading" })
          setActor(email)
          check(email)
            .then((ok) => {
              // Ignore the answer if the person has switched account meanwhile.
              if (auth.currentUser?.uid !== user.uid) return
              update({ status: ok ? "allowed" : "refused", email })
            })
            .catch(fail)
        })
      })
      .catch(fail)

    return () => {
      active = false
      unsubscribe()
    }
  }, [check])

  return state
}
