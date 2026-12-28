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
  type QueryConstraint,
} from "firebase/firestore/lite"
import { getDb } from "@/lib/firebase"
import { todayInIndia } from "@/lib/format"
import { prepareImage } from "@/lib/image"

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
  image_id: string | null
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

export interface ContactInfo {
  address: string
  phone: string
  email: string
  office_hours: string
}

export const DEFAULT_CONTACT: ContactInfo = {
  address: "Shriram Park63, Perungalathur, Chennai, Tamil Nadu, India",
  phone: "",
  email: "",
  office_hours: "",
}

/** What the admin chose to do with the photo of an item. */
export interface ImageChange {
  file: File | null
  remove: boolean
  currentId: string | null
}

type Fields<T> = Omit<T, keyof Stored | "image_id">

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
    if (image.file) {
      const photo = doc(collection(db, "images"))
      batch.set(photo, { data: await prepareImage(image.file) })
      data.image_id = photo.id
    } else if (image.remove || !id) {
      data.image_id = null
    }
    if (image.currentId && (image.file || image.remove)) {
      batch.delete(doc(db, "images", image.currentId))
    }
  }

  if (id) batch.update(doc(db, name, id), data)
  else batch.set(doc(collection(db, name)), { ...data, created_at: serverTimestamp() })
  await batch.commit()
}

async function remove(name: string, item: { id: string; image_id?: string | null }) {
  const db = await getDb()
  const batch = writeBatch(db)
  batch.delete(doc(db, name, item.id))
  if (item.image_id) batch.delete(doc(db, "images", item.image_id))
  await batch.commit()
}

const imageCache = new Map<string, Promise<string | null>>()
let contactCache: Promise<ContactInfo> | null = null

export const api = {
  announcements: {
    list: (max = MAX_LIST) =>
      list<Announcement>(
        "announcements",
        orderBy("is_pinned", "desc"),
        orderBy("created_at", "desc"),
        limit(max)
      ),
    get: (id: string) => get<Announcement>("announcements", id),
    save: (id: string | null, data: Fields<Announcement>, image: ImageChange) =>
      save("announcements", id, data, image),
    remove: (item: Announcement) => remove("announcements", item),
  },

  events: {
    /** Latest date first. */
    list: (max = MAX_LIST) =>
      list<CommunityEvent>("events", orderBy("event_date", "desc"), limit(max)),
    /** Soonest first, starting today. */
    upcoming: (max = MAX_LIST) =>
      list<CommunityEvent>(
        "events",
        where("event_date", ">=", todayInIndia()),
        orderBy("event_date", "asc"),
        limit(max)
      ),
    /** Most recent first. */
    past: (max: number) =>
      list<CommunityEvent>(
        "events",
        where("event_date", "<", todayInIndia()),
        orderBy("event_date", "desc"),
        limit(max)
      ),
    save: (id: string | null, data: Fields<CommunityEvent>, image: ImageChange) =>
      save("events", id, data, image),
    remove: (item: CommunityEvent) => remove("events", item),
  },

  bearers: {
    list: () => list<Bearer>("bearers", orderBy("sort_order", "asc"), limit(MAX_LIST)),
    save: (id: string | null, data: Fields<Bearer>, image: ImageChange) =>
      save("bearers", id, data, image),
    remove: (item: Bearer) => remove("bearers", item),
  },

  documents: {
    list: () =>
      list<CommunityDocument>("documents", orderBy("created_at", "desc"), limit(MAX_LIST)),
    save: (id: string | null, data: Fields<CommunityDocument>) => save("documents", id, data),
    remove: (item: CommunityDocument) => remove("documents", item),
  },

  images: {
    get: (id: string) => {
      let data = imageCache.get(id)
      if (!data) {
        data = get<{ data: string }>("images", id).then((i) => i?.data ?? null)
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
      await setDoc(doc(await getDb(), "settings", "contact"), { ...data })
      contactCache = null
    },
  },

  admins: {
    isAdmin: async (email: string) => (await get("admins", email)) !== null,
    list: async () => (await list<{ id: string }>("admins", limit(MAX_LIST))).map((a) => a.id),
    add: async (email: string) => {
      const id = email.trim().toLowerCase()
      await setDoc(doc(await getDb(), "admins", id), { added_at: serverTimestamp() })
    },
    remove: async (email: string) => deleteDoc(doc(await getDb(), "admins", email)),
  },

  backup: { create: createBackup, restore: restoreBackup },
}

/* ---------------- Backup ---------------- */

// Photos first, so a restored item never points to a missing photo.
const BACKUP_COLLECTIONS = ["images", "announcements", "events", "bearers", "documents", "settings"]
const DATE_FIELDS = ["created_at", "updated_at"]

export interface Backup {
  app: "park63"
  version: 1
  created_at: string
  collections: Record<string, Record<string, DocumentData>>
}

/** Everything the site shows. The admin list is left out on purpose. */
async function createBackup(): Promise<Backup> {
  const collections: Backup["collections"] = {}
  for (const name of BACKUP_COLLECTIONS) {
    const records: Record<string, DocumentData> = {}
    if (name === "settings") {
      const contact = await get<ContactInfo & { id: string }>(name, "contact")
      if (contact) records.contact = contact
    } else {
      const page = name === "images" ? 20 : MAX_LIST
      let last: string | null = null
      for (;;) {
        const rows: { id: string }[] = await list(
          name,
          orderBy(documentId()),
          ...(last ? [startAfter(last)] : []),
          limit(page)
        )
        for (const row of rows) records[row.id] = row
        if (rows.length < page) break
        last = rows[rows.length - 1].id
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
  contactCache = null
  imageCache.clear()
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
