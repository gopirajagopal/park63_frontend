import { initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app"
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore/lite"

/** Everything except a production build talks to the local emulators. */
export const USE_EMULATORS = import.meta.env.MODE !== "production"

async function loadConfig(): Promise<FirebaseOptions> {
  if (USE_EMULATORS) {
    return { apiKey: "local", projectId: "demo-park63", authDomain: "localhost", appId: "local" }
  }
  // Firebase Hosting serves the settings of whichever project the site is
  // deployed to, so the same build works for any Google account.
  const res = await fetch("/__/firebase/init.json")
  if (!res.ok) throw new Error("Could not load the site settings")
  return res.json()
}

let appPromise: Promise<FirebaseApp> | null = null
let dbPromise: Promise<Firestore> | null = null

export function getFirebaseApp() {
  appPromise ??= loadConfig()
    .then((config) => initializeApp(config))
    .catch((e) => {
      appPromise = null // allow a retry after a network failure
      throw e
    })
  return appPromise
}

export function getDb() {
  dbPromise ??= getFirebaseApp()
    .then((app) => {
      const db = getFirestore(app)
      if (USE_EMULATORS) connectFirestoreEmulator(db, "127.0.0.1", 8080)
      return db
    })
    .catch((e) => {
      dbPromise = null
      throw e
    })
  return dbPromise
}
