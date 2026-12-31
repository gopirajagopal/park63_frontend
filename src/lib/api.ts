import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
  type QueryConstraint,
  type WriteBatch,
} from "firebase/firestore/lite"
import type { Register } from "@/lib/assistant"
import { getDb } from "@/lib/firebase"
import { todayInIndia } from "@/lib/format"
import { keptPhoto, prepareImage } from "@/lib/image"
import { isPdf, pdfToPictures } from "@/lib/pdf"

interface Stored {
  id: string
  created_at: string
  updated_at: string
}

export interface Announcement extends Stored {
  title: string
  content: string
  category: string
  is_pinned: boolean
  /** The photo, or a small picture of the PDF's first page. */
  image_id: string | null
  /** Pictures of each page, when a PDF was added. Older notices don't have this. */
  pages?: string[]
}

export interface CommunityEvent extends Stored {
  title: string
  description: string
  /** YYYY-MM-DD */
  event_date: string
  location: string
  image_id: string | null
}

export interface Bearer extends Stored {
  name: string
  role: string
  bio: string
  sort_order: number
  image_id: string | null
}

export interface CommunityDocument extends Stored {
  title: string
  description: string
  category: string
  /** Google Drive link */
  url: string
}

export interface HistoryEntry {
  id: string
  at: string
  by: string
  action: string
  item: string
}

export interface ContactInfo {
  address: string
  phone: string
  email: string
  office_hours: string
}

/** Whether the assistant may use Google's AI, and how. The site key is public by design. */
export interface AssistantSettings {
  ai_on: boolean
  site_key: string
  model: string
}

export const DEFAULT_ASSISTANT: AssistantSettings = {
  ai_on: false,
  site_key: "",
  model: "gemini-3.5-flash-lite",
}

export const DEFAULT_CONTACT: ContactInfo = {
  address: "Park63, Perungalathur, Chennai, Tamil Nadu, India",
  phone: "",
  email: "",
  office_hours: "",
}

/** What the admin chose to do with the photo of an item. */
export interface ImageChange {
  file: File | null
  remove: boolean
  currentId: string | null
  /** Given only for items that can hold a PDF: the pages saved now. */
  currentPages?: string[]
}

type Fields<T> = Omit<T, keyof Stored | "image_id" | "pages">

const LABELS: Record<string, string> = {
  announcements: "announcement",
  events: "event",
  bearers: "office bearer",
  documents: "document",
  private_documents: "private document",
}

let actor = ""
/** Tells this file who is signed in, for the change history. */
export function setActor(email: string) {
  actor = email
}

/** Adds a line to the change history, saved together with the change itself. */
function record(db: Firestore, batch: WriteBatch, action: string, item = "") {
  batch.set(doc(collection(db, "history")), {
    at: serverTimestamp(),
    by: actor,
    action,
    item: item.slice(0, 200),
  })
}

/** Keeps public lists for two minutes, so moving between pages costs no new reads. */
const KEEP_MS = 2 * 60 * 1000
const kept = new Map<string, { at: number; data: Promise<unknown> }>()
export function forgetLists() {
  kept.clear()
}
function keep<T>(key: string, load: () => Promise<T>): Promise<T> {
  const found = kept.get(key)
  if (found && Date.now() - found.at < KEEP_MS) return found.data as Promise<T>
  const data = load()
  kept.set(key, { at: Date.now(), data })
  data.catch(() => kept.delete(key))
  return data
}

/** The most records one request may read, also enforced by firestore.rules. */
export const MAX_LIST = 500

function toPlain(data: DocumentData): DocumentData {
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [
      k,
      v instanceof Timestamp ? v.toDate().toISOString() : v,
    ])
  )
}

async function list<T>(name: string, ...constraints: QueryConstraint[]): Promise<T[]> {
  const snap = await getDocs(query(collection(await getDb(), name), ...constraints))
  return snap.docs.map((d) => ({ id: d.id, ...toPlain(d.data()) }) as T)
}

/** Every record, however many there are. */
async function listAll<T extends { id: string }>(name: string, page = MAX_LIST): Promise<T[]> {
  const all: T[] = []
  for (;;) {
    const rows: T[] = await list(
      name,
      orderBy(documentId()),
      ...(all.length ? [startAfter(all[all.length - 1].id)] : []),
      limit(page)
    )
    all.push(...rows)
    if (rows.length < page) return all
  }
}

async function get<T>(name: string, id: string): Promise<T | null> {
  const snap = await getDoc(doc(await getDb(), name, id))
  return snap.exists() ? ({ id: snap.id, ...toPlain(snap.data()) } as T) : null
}

/** Saves an item and its photo together, so neither is ever saved alone. */
async function save(name: string, id: string | null, fields: object, image?: ImageChange) {
  const db = await getDb()
  const batch = writeBatch(db)
  const data: DocumentData = { ...fields, updated_at: serverTimestamp() }

  if (image) {
    const add = (picture: string) => {
      const ref = doc(collection(db, "images"))
      batch.set(ref, { data: picture })
      return ref.id
    }
    if (image.file) {
      if (image.currentPages && isPdf(image.file)) {
        const { cover, pages } = await pdfToPictures(image.file)
        data.image_id = add(cover)
        data.pages = pages.map(add)
      } else {
        data.image_id = add(await prepareImage(image.file))
        if (image.currentPages) data.pages = []
      }
    } else if (image.remove || !id) {
      data.image_id = null
    }
    if (image.currentId && (image.file || image.remove)) {
      for (const old of [image.currentId, ...(image.currentPages ?? [])]) {
        batch.delete(doc(db, "images", old))
      }
      if (image.remove && !image.file && image.currentPages) data.pages = []
    }
  }

  if (id) batch.update(doc(db, name, id), data)
  else batch.set(doc(collection(db, name)), { ...data, created_at: serverTimestamp() })
  const { title, name: person } = fields as { title?: string; name?: string }
  record(db, batch, `${id ? "Edited" : "Added"} ${LABELS[name]}`, title ?? person)
  await batch.commit()
  forgetLists()
}

/** Private documents are kept apart, so moving one means deleting the other copy. */
async function saveDocument(
  item: (CommunityDocument & { is_private: boolean }) | null,
  data: Fields<CommunityDocument>,
  isPrivate: boolean
) {
  const name = isPrivate ? "private_documents" : "documents"
  if (!item || item.is_private === isPrivate) return save(name, item?.id ?? null, data)
  const db = await getDb()
  const batch = writeBatch(db)
  batch.set(doc(db, name, item.id), {
    ...data,
    created_at: Timestamp.fromDate(new Date(item.created_at)),
    updated_at: serverTimestamp(),
  })
  batch.delete(doc(db, isPrivate ? "documents" : "private_documents", item.id))
  record(db, batch, `Made document ${isPrivate ? "private" : "public"}`, data.title)
  await batch.commit()
  forgetLists()
}

async function remove(
  name: string,
  item: { id: string; image_id?: string | null; pages?: string[]; title?: string; name?: string }
) {
  const db = await getDb()
  const batch = writeBatch(db)
  batch.delete(doc(db, name, item.id))
  for (const picture of [item.image_id, ...(item.pages ?? [])]) {
    if (picture) batch.delete(doc(db, "images", picture))
  }
  record(db, batch, `Deleted ${LABELS[name]}`, item.title ?? item.name)
  await batch.commit()
  forgetLists()
}

const cleanEmail = (email: string) => email.trim().toLowerCase()

/** People listed by email. */
function people(name: "admins", label: string) {
  return {
    has: async (email: string) => (await get(name, email)) !== null,
    list: async () => (await listAll(name)).map((p) => p.id),
    add: async (emails: string[]) => {
      const db = await getDb()
      const ids = [...new Set(emails.map(cleanEmail))]
      // Small groups, because the security rules limit the checks in one request.
      for (let i = 0; i < ids.length; i += 10) {
        const group = ids.slice(i, i + 10)
        const batch = writeBatch(db)
        for (const id of group) batch.set(doc(db, name, id), { added_at: serverTimestamp() })
        record(db, batch, `Added ${label}`, group.join(", "))
        await batch.commit()
      }
    },
    remove: async (email: string) => {
      const db = await getDb()
      const batch = writeBatch(db)
      batch.delete(doc(db, name, email))
      record(db, batch, `Removed ${label}`, email)
      await batch.commit()
    },
  }
}

const imageCache = new Map<string, Promise<string | null>>()
let contactCache: Promise<ContactInfo> | null = null

export const api = {
  announcements: {
    list: (max = MAX_LIST) =>
      keep(`announcements ${max}`, () =>
        list<Announcement>(
          "announcements",
          orderBy("is_pinned", "desc"),
          orderBy("created_at", "desc"),
          limit(max)
        )
      ),
    get: (id: string) => get<Announcement>("announcements", id),
    save: (id: string | null, data: Fields<Announcement>, image: ImageChange) =>
      save("announcements", id, data, image),
    remove: (item: Announcement) => remove("announcements", item),
  },

  events: {
    /** Latest date first. */
    list: (max = MAX_LIST) =>
      keep(`events ${max}`, () =>
        list<CommunityEvent>("events", orderBy("event_date", "desc"), limit(max))
      ),
    /** Soonest first, starting today. */
    upcoming: (max = MAX_LIST) =>
      keep(`upcoming ${max}`, () =>
        list<CommunityEvent>(
          "events",
          where("event_date", ">=", todayInIndia()),
          orderBy("event_date", "asc"),
          limit(max)
        )
      ),
    /** Most recent first. */
    past: (max: number) =>
      keep(`past ${max}`, () =>
        list<CommunityEvent>(
          "events",
          where("event_date", "<", todayInIndia()),
          orderBy("event_date", "desc"),
          limit(max)
        )
      ),
    save: (id: string | null, data: Fields<CommunityEvent>, image: ImageChange) =>
      save("events", id, data, image),
    remove: (item: CommunityEvent) => remove("events", item),
  },

  bearers: {
    list: () =>
      keep("bearers", () =>
        list<Bearer>("bearers", orderBy("sort_order", "asc"), limit(MAX_LIST))
      ),
    save: (id: string | null, data: Fields<Bearer>, image: ImageChange) =>
      save("bearers", id, data, image),
    remove: (item: Bearer) => remove("bearers", item),
  },

  documents: {
    list: () =>
      keep("documents", () =>
        list<CommunityDocument>("documents", orderBy("created_at", "desc"), limit(MAX_LIST))
      ),
    /** Refused by the database unless the person is signed in. */
    listPrivate: () =>
      list<CommunityDocument>("private_documents", orderBy("created_at", "desc"), limit(MAX_LIST)),
    save: saveDocument,
    remove: (item: CommunityDocument & { is_private: boolean }) =>
      remove(item.is_private ? "private_documents" : "documents", item),
  },

  images: {
    get: (id: string) => {
      let data = imageCache.get(id)
      if (!data) {
        data = keptPhoto(id, async () => (await get<{ data: string }>("images", id))?.data ?? null)
        data.catch(() => imageCache.delete(id))
        imageCache.set(id, data)
      }
      return data
    },
  },

  contact: {
    get: () => {
      if (!contactCache) {
        contactCache = get<ContactInfo>("settings", "contact").then((c) => ({
          address: c?.address || DEFAULT_CONTACT.address,
          phone: c?.phone ?? "",
          email: c?.email ?? "",
          office_hours: c?.office_hours ?? "",
        }))
        contactCache.catch(() => (contactCache = null))
      }
      return contactCache
    },
    save: async (data: ContactInfo) => {
      const db = await getDb()
      const batch = writeBatch(db)
      batch.set(doc(db, "settings", "contact"), { ...data })
      record(db, batch, "Edited contact details")
      await batch.commit()
      contactCache = null
    },
  },

  /** The community rules that the assistant answers from, kept as one record. */
  rules: {
    get: () =>
      keep("rules", async () => {
        const saved = await get<{ data: string }>("rules", "register")
        return saved ? (JSON.parse(saved.data) as Register) : null
      }),
    load: loadRules,
    remove: async () => {
      const db = await getDb()
      const old = await api.rules.get()
      const batch = writeBatch(db)
      batch.delete(doc(db, "rules", "register"))
      record(db, batch, "Removed the community rules")
      await batch.commit()
      forgetLists()
      await deletePhotos(rulePhotos(old))
    },
  },

  assistant: {
    get: () =>
      keep("assistant", async (): Promise<AssistantSettings> => {
        const s = await get<AssistantSettings>("settings", "assistant")
        return s ? { ai_on: s.ai_on, site_key: s.site_key, model: s.model } : DEFAULT_ASSISTANT
      }),
    save: async (data: AssistantSettings) => {
      const db = await getDb()
      const batch = writeBatch(db)
      batch.set(doc(db, "settings", "assistant"), { ...data })
      record(db, batch, `Turned AI answers ${data.ai_on ? "on" : "off"}`)
      await batch.commit()
      forgetLists()
    },
  },

  admins: people("admins", "admin"),

  history: {
    list: (max: number) => list<HistoryEntry>("history", orderBy("at", "desc"), limit(max)),
  },

  backup: {
    create: createBackup,
    restore: restoreBackup,
    /** When someone last downloaded a backup. */
    last: async () => (await get<{ at: string }>("settings", "backup"))?.at ?? null,
    markDone: async () => {
      const db = await getDb()
      const batch = writeBatch(db)
      batch.set(doc(db, "settings", "backup"), { at: serverTimestamp() })
      record(db, batch, "Downloaded a backup")
      await batch.commit()
    },
  },
}

/* ---------------- Community rules ---------------- */

const rulePhotos = (r: Register | null) => (r?.rules ?? []).flatMap((x) => x.images.map((i) => i.id))

async function deletePhotos(ids: string[]) {
  const db = await getDb()
  for (const id of new Set(ids)) await deleteDoc(doc(db, "images", id))
}

/** Replaces all rules with those in a rules file. Returns how many it holds. */
async function loadRules(text: string): Promise<number> {
  let file: Register & { app: string; version: number; images: Record<string, string> }
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error("This is not a Park63 rules file.")
  }
  if (file?.app !== "park63-rules" || file.version !== 1 || !file.rules?.length || !file.images) {
    throw new Error("This is not a Park63 rules file.")
  }
  const { updated, notice, rules, tables, open, images } = file
  const register: Register = { updated, notice, rules, tables, open }
  const needed = new Set(rulePhotos(register))
  for (const id of needed) {
    if (!/^rule-[0-9a-f]{16}$/.test(id) || !images[id]) throw new Error("This rules file is incomplete.")
  }
  forgetLists()
  const old = await api.rules.get()
  const db = await getDb()
  // Pictures first, so a rule never points to a missing one.
  for (const id of needed) {
    if (!(await getDoc(doc(db, "images", id))).exists()) {
      await setDoc(doc(db, "images", id), { data: images[id] })
    }
  }
  const batch = writeBatch(db)
  batch.set(doc(db, "rules", "register"), {
    data: JSON.stringify(register),
    updated_at: serverTimestamp(),
  })
  record(db, batch, "Loaded community rules", `${rules.length} rules, ${updated}`)
  await batch.commit()
  forgetLists()
  await deletePhotos(rulePhotos(old).filter((id) => !needed.has(id)))
  return rules.length
}

/* ---------------- Backup ---------------- */

// Photos first, so a restored item never points to a missing photo.
const BACKUP_COLLECTIONS = [
  "images",
  "announcements",
  "events",
  "bearers",
  "documents",
  "private_documents",
  "rules",
  "settings",
]
const DATE_FIELDS = ["created_at", "updated_at", "added_at"]

export interface Backup {
  app: "park63"
  version: 1
  created_at: string
  collections: Record<string, Record<string, DocumentData>>
}

/** Everything the site shows. The admin list and history are left out on purpose. */
async function createBackup(): Promise<Backup> {
  const collections: Backup["collections"] = {}
  for (const name of BACKUP_COLLECTIONS) {
    const records: Record<string, DocumentData> = {}
    if (name === "settings") {
      const contact = await get<ContactInfo & { id: string }>(name, "contact")
      if (contact) records.contact = contact
      const assistant = await get<AssistantSettings & { id: string }>(name, "assistant")
      if (assistant) records.assistant = assistant
    } else {
      for (const row of await listAll(name, name === "images" ? 20 : MAX_LIST)) {
        records[row.id] = row
      }
    }
    collections[name] = Object.fromEntries(
      Object.entries(records).map(([key, { id: _id, ...data }]) => [key, data])
    )
  }
  return { app: "park63", version: 1, created_at: new Date().toISOString(), collections }
}

/** Puts back every record in the file. Newer records not in it are kept. */
async function restoreBackup(text: string): Promise<number> {
  let backup: Backup
  try {
    backup = JSON.parse(text)
  } catch {
    throw new Error("This is not a Park63 backup file.")
  }
  if (backup?.app !== "park63" || backup.version !== 1 || !backup.collections) {
    throw new Error("This is not a Park63 backup file.")
  }
  const db = await getDb()
  let count = 0
  for (const name of BACKUP_COLLECTIONS) {
    for (const [id, saved] of Object.entries(backup.collections[name] ?? {})) {
      // Photos are never edited, so one that still exists needs no write.
      if (name === "images" && (await getDoc(doc(db, name, id))).exists()) continue
      // A document made private since the backup must not become public again.
      if (name === "documents" && (await get("private_documents", id))) continue
      if (name === "private_documents") await deleteDoc(doc(db, "documents", id))
      const data = { ...saved }
      for (const field of DATE_FIELDS) {
        if (typeof data[field] === "string") {
          data[field] = Timestamp.fromDate(new Date(data[field]))
        }
      }
      await setDoc(doc(db, name, id), data)
      count++
    }
  }
  const batch = writeBatch(db)
  record(db, batch, "Restored a backup", `${count} records`)
  await batch.commit()
  contactCache = null
  imageCache.clear()
  forgetLists()
  return count
}

/* ---------------- Errors ---------------- */

export function errorMessage(e: unknown): string {
  const code = (e as { code?: string } | null)?.code ?? ""
  if (code.endsWith("permission-denied")) {
    return "You don't have permission to do this. Sign in again with an admin account."
  }
  if (code.endsWith("resource-exhausted")) {
    return "The site has reached its free daily limit. Please try again tomorrow."
  }
  if (code.endsWith("popup-blocked")) {
    return "Your browser blocked the sign-in window. Allow pop-ups for this site and try again."
  }
  if (code.endsWith("unauthorized-domain")) {
    return "Sign-in is not enabled for this web address yet. Add it in Firebase, under Authentication settings."
  }
  if (
    ["unavailable", "unknown", "network-request-failed"].some((c) => code.endsWith(c)) ||
    e instanceof TypeError
  ) {
    return "Could not reach the server. Check your internet connection and try again."
  }
  if (code) return `Something went wrong (${code}). Please try again.`
  return e instanceof Error ? e.message : "Something went wrong. Please try again."
}
