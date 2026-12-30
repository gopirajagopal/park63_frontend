// Checks firestore.rules against the local emulator. Run with: npm test
import assert from "node:assert/strict"
import { after, before, beforeEach, test } from "node:test"
import { deleteApp, initializeApp } from "firebase/app"
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore,
  limit, query, serverTimestamp, setDoc, setLogLevel, updateDoc,
} from "firebase/firestore/lite"

// Refused requests are expected here, so keep them out of the output.
setLogLevel("silent")

const PROJECT = "demo-park63"
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080").split(":")
const ADMIN = "admin@example.com"
const apps = []

function connect(name, mockUserToken) {
  const app = initializeApp({ projectId: PROJECT, apiKey: "local" }, name)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, host, Number(port), mockUserToken ? { mockUserToken } : {})
  return db
}
const user = (email, verified = true) => ({ sub: email, email, email_verified: verified })

const visitor = connect("visitor")
const admin = connect("admin", user(ADMIN))
const resident = connect("resident", user("resident@example.com"))
const unverified = connect("unverified", user(ADMIN, false))
const noEmail = connect("no-email", { sub: "anonymous" })
const outsiders = { visitor, resident, unverified, noEmail }

const base = `http://${host}:${port}`
// The emulator accepts "owner" as a token that bypasses the rules.
async function seedAdmin(email) {
  const url = `${base}/v1/projects/${PROJECT}/databases/(default)/documents/admins/${email}`
  const res = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: "{}",
  })
  assert.equal(res.status, 200)
}

const dates = () => ({ created_at: serverTimestamp(), updated_at: serverTimestamp() })
const jpeg = "data:image/jpeg;base64," + "A".repeat(100)
const good = {
  announcements: () => ({ title: "Notice", content: "Text", category: "general", is_pinned: false, image_id: null, ...dates() }),
  events: () => ({ title: "Pongal", description: "", event_date: "2027-01-14", location: "", image_id: null, ...dates() }),
  bearers: () => ({ name: "A", role: "President", bio: "", sort_order: 1, image_id: null, ...dates() }),
  documents: () => ({ title: "Bye-laws", description: "", category: "general", url: "https://drive.google.com/file/d/1/view", ...dates() }),
  images: () => ({ data: jpeg }),
  private_documents: () => ({ title: "SOP", description: "", category: "general", url: "https://drive.google.com/file/d/2/view", ...dates() }),
}
const assistant = { ai_on: false, site_key: "", model: "gemini-3.5-flash-lite" }
const contact = { address: "Park63", phone: "", email: "", office_hours: "" }

const denied = (promise, why) => assert.rejects(promise, { code: "permission-denied" }, why)

before(async () => {
  const res = await fetch(base).catch(() => null)
  assert.ok(res, "Start this with npm test, which runs the emulator")
})
beforeEach(async () => {
  await fetch(`${base}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" })
  await seedAdmin(ADMIN)
})
after(() => Promise.all(apps.map(deleteApp)))

test("an admin can add, edit and delete every kind of item", async () => {
  for (const [name, data] of Object.entries(good)) {
    const ref = doc(admin, name, "x")
    await setDoc(ref, data())
    if (name !== "images") await updateDoc(ref, { updated_at: serverTimestamp() })
    await deleteDoc(ref)
  }
  await setDoc(doc(admin, "settings", "contact"), contact)
})

test("nobody else can add, edit or delete anything", async () => {
  await setDoc(doc(admin, "settings", "contact"), contact)
  for (const [name, data] of Object.entries(good)) {
    await setDoc(doc(admin, name, "x"), data())
    for (const [who, db] of Object.entries(outsiders)) {
      await denied(setDoc(doc(db, name, "new"), data()), `${who} create ${name}`)
      await denied(setDoc(doc(db, name, "x"), data()), `${who} overwrite ${name}`)
      await denied(deleteDoc(doc(db, name, "x")), `${who} delete ${name}`)
    }
  }
  for (const db of Object.values(outsiders)) {
    await denied(setDoc(doc(db, "settings", "contact"), contact))
    await denied(setDoc(doc(db, "admins", "evil@example.com"), { added_at: serverTimestamp() }))
    await denied(deleteDoc(doc(db, "admins", ADMIN)))
  }
})

test("everyone can read public items, with a limit on each request", async () => {
  for (const name of ["announcements", "events", "bearers", "documents"]) {
    await setDoc(doc(admin, name, "x"), good[name]())
    assert.ok((await getDoc(doc(visitor, name, "x"))).exists())
    assert.equal((await getDocs(query(collection(visitor, name), limit(500)))).size, 1)
    await denied(getDocs(collection(visitor, name)), `${name} without limit`)
    await denied(getDocs(query(collection(visitor, name), limit(501))), `${name} over limit`)
  }
  await setDoc(doc(admin, "images", "x"), good.images())
  assert.ok((await getDoc(doc(visitor, "images", "x"))).exists())
  await denied(getDocs(query(collection(visitor, "images"), limit(10))), "bulk photo download")
  await getDoc(doc(visitor, "settings", "contact"))
})

test("private documents are only for listed people and admins", async () => {
  await setDoc(doc(admin, "private_documents", "x"), good.private_documents())
  const all = (db) => getDocs(query(collection(db, "private_documents"), limit(10)))
  for (const [who, db] of Object.entries(outsiders)) {
    await denied(all(db), `${who} list`)
    await denied(getDoc(doc(db, "private_documents", "x")), `${who} get`)
  }
  assert.equal((await all(admin)).size, 1)

  const reader = doc(admin, "readers", "resident@example.com")
  await setDoc(reader, { added_at: serverTimestamp() })
  assert.equal((await all(resident)).size, 1)
  await denied(getDocs(collection(resident, "private_documents")), "without limit")
  await denied(setDoc(doc(resident, "private_documents", "y"), good.private_documents()))
  await denied(setDoc(doc(resident, "readers", "friend@example.com"), { added_at: serverTimestamp() }))
  await denied(getDocs(query(collection(resident, "readers"), limit(10))), "reader list")
  await denied(getDoc(doc(resident, "readers", "someone@example.com")), "another reader")
  const unverifiedReader = connect("unverified-reader", user("resident@example.com", false))
  await denied(all(unverifiedReader), "unverified reader")

  await deleteDoc(reader)
  await denied(all(resident), "removed reader")
  await denied(setDoc(doc(admin, "readers", "Upper@Example.com"), { added_at: serverTimestamp() }))
})

test("the change history can't be faked, changed or read by others", async () => {
  const entry = (by = ADMIN) => ({ at: serverTimestamp(), by, action: "Added notice", item: "Lift" })
  const ref = doc(admin, "history", "x")
  await setDoc(ref, entry())
  await denied(setDoc(ref, entry()), "overwrite")
  await denied(deleteDoc(ref), "delete")
  await denied(setDoc(doc(admin, "history", "y"), entry("other@example.com")), "another name")
  await denied(setDoc(doc(admin, "history", "y"), { ...entry(), at: new Date(0) }), "another time")
  await denied(setDoc(doc(resident, "history", "y"), entry("resident@example.com")), "not an admin")
  await denied(getDocs(query(collection(resident, "history"), limit(10))))
  await denied(getDocs(query(collection(visitor, "history"), limit(10))))
  assert.equal((await getDocs(query(collection(admin, "history"), limit(10)))).size, 1)
  await setDoc(doc(admin, "settings", "backup"), { at: serverTimestamp() })
  await denied(getDoc(doc(visitor, "settings", "backup")))
})

test("the admin list is private", async () => {
  await denied(getDoc(doc(visitor, "admins", ADMIN)))
  await denied(getDoc(doc(resident, "admins", ADMIN)))
  await denied(getDoc(doc(unverified, "admins", ADMIN)))
  await denied(getDocs(query(collection(resident, "admins"), limit(10))))
  assert.equal((await getDoc(doc(resident, "admins", "resident@example.com"))).exists(), false)
  assert.equal((await getDocs(query(collection(admin, "admins"), limit(10)))).size, 1)
})

test("admins can add and remove others, but not themselves", async () => {
  const added = { added_at: serverTimestamp() }
  await setDoc(doc(admin, "admins", "second@example.com"), added)
  const second = connect("second", user("Second@Example.com"))
  await setDoc(doc(second, "events", "x"), good.events())
  await denied(deleteDoc(doc(admin, "admins", ADMIN)))
  await deleteDoc(doc(admin, "admins", "second@example.com"))
  await denied(setDoc(doc(second, "events", "y"), good.events()), "removed admin")
  await denied(setDoc(doc(admin, "admins", "Upper@Example.com"), added))
  await denied(setDoc(doc(admin, "admins", "not-an-email"), added))
})

test("bad data is refused, even from an admin", async () => {
  const bad = {
    announcements: [{ title: "" }, { title: "x".repeat(201) }, { is_pinned: "yes" }, { extra: 1 }, { created_at: "today" }],
    events: [{ event_date: "14-01-2027" }, { event_date: "" }, { title: 5 }],
    bearers: [{ sort_order: 1.5 }, { name: "" }],
    documents: [
      { url: "javascript:alert(1)" }, { url: "http://drive.google.com/x" },
      { url: "https://drive.google.com.evil.example/x" }, { url: "https://evil.example/https://drive.google.com/x" },
    ],
    images: [
      { data: "data:text/html;base64," + "A".repeat(100) }, { data: jpeg + '"onerror=' },
      { data: "data:image/jpeg;base64," + "A".repeat(700_001) },
    ],
  }
  for (const [name, changes] of Object.entries(bad)) {
    for (const change of changes) {
      await denied(setDoc(doc(admin, name, "x"), { ...good[name](), ...change }), `${name} ${JSON.stringify(change).slice(0, 60)}`)
    }
  }
  const { title: _title, ...untitled } = good.announcements()
  await denied(setDoc(doc(admin, "announcements", "x"), untitled), "missing field")
})

test("anything not listed in the rules is closed", async () => {
  await denied(getDoc(doc(admin, "other", "x")))
  await denied(setDoc(doc(admin, "other", "x"), { a: 1 }))
  await denied(setDoc(doc(admin, "settings", "other"), contact))
})

test("anyone can read the community rules and assistant settings, only admins can change them", async () => {
  const rules = () => ({ data: '{"rules":[]}', updated_at: serverTimestamp() })
  await setDoc(doc(admin, "rules", "register"), rules())
  await setDoc(doc(admin, "settings", "assistant"), assistant)
  assert.ok((await getDoc(doc(visitor, "rules", "register"))).exists())
  assert.ok((await getDoc(doc(visitor, "settings", "assistant"))).exists())
  for (const [who, db] of Object.entries(outsiders)) {
    await denied(setDoc(doc(db, "rules", "register"), rules()), `${who} changed the rules`)
    await denied(deleteDoc(doc(db, "rules", "register")), `${who} deleted the rules`)
    await denied(setDoc(doc(db, "settings", "assistant"), assistant), `${who} changed the assistant`)
  }
  // The backup lists this collection.
  assert.equal((await getDocs(query(collection(admin, "rules"), limit(500)))).size, 1)
  await denied(setDoc(doc(admin, "rules", "other"), rules()), "only one register")
  await denied(setDoc(doc(admin, "rules", "register"), { ...rules(), extra: 1 }), "extra field")
  await denied(setDoc(doc(admin, "settings", "assistant"), { ...assistant, model: "x/../y" }), "bad model")
  await denied(setDoc(doc(admin, "settings", "assistant"), { ...assistant, ai_on: "yes" }), "bad switch")
  await deleteDoc(doc(admin, "rules", "register"))
})
