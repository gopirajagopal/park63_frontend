const TOKEN_KEY = "park63_token"
const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  }
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json"
  }
  if (token) headers["Authorization"] = `Bearer ${token}`

  const res = await fetch(API_BASE + path, { ...options, headers })
  if (res.status === 401) {
    setToken(null)
    if (location.pathname.startsWith("/admin") && location.pathname !== "/admin/login") {
      location.href = "/admin/login"
    }
    throw new Error("Unauthorized")
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed: ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

export interface Announcement {
  id: number
  title: string
  content: string
  category: string
  is_pinned: boolean
  image_filename?: string | null
  created_at: string
  updated_at?: string
}

export interface CommunityEvent {
  id: number
  title: string
  description: string
  event_date: string
  location: string
  image_filename?: string | null
  created_at: string
}

export interface Bearer {
  id: number
  name: string
  role: string
  bio: string
  sort_order: number
  image_filename?: string | null
  created_at: string
}

export interface CommunityDocument {
  id: number
  title: string
  description: string
  category: string
  original_filename: string
  content_type: string
  file_size: number
  created_at: string
}

export const api = {
  login: (username: string, password: string) =>
    request<{ access_token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  announcements: {
    list: () => request<Announcement[]>("/api/announcements"),
    get: (id: number) => request<Announcement>(`/api/announcements/${id}`),
    create: (data: Partial<Announcement>) =>
      request<Announcement>("/api/announcements", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: Partial<Announcement>) =>
      request<Announcement>(`/api/announcements/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id: number) => request<void>(`/api/announcements/${id}`, { method: "DELETE" }),
  },

  events: {
    list: () => request<CommunityEvent[]>("/api/events"),
    create: (data: Partial<CommunityEvent>) =>
      request<CommunityEvent>("/api/events", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: Partial<CommunityEvent>) =>
      request<CommunityEvent>(`/api/events/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id: number) => request<void>(`/api/events/${id}`, { method: "DELETE" }),
  },

  bearers: {
    list: () => request<Bearer[]>("/api/bearers"),
    create: (data: Partial<Bearer>) =>
      request<Bearer>("/api/bearers", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: Partial<Bearer>) =>
      request<Bearer>(`/api/bearers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id: number) => request<void>(`/api/bearers/${id}`, { method: "DELETE" }),
  },

  documents: {
    list: () => request<CommunityDocument[]>("/api/documents"),
    upload: (data: { title: string; description: string; category: string; file: File }) => {
      const fd = new FormData()
      fd.append("title", data.title)
      fd.append("description", data.description)
      fd.append("category", data.category)
      fd.append("file", data.file)
      return request<CommunityDocument>("/api/documents", { method: "POST", body: fd })
    },
    remove: (id: number) => request<void>(`/api/documents/${id}`, { method: "DELETE" }),
    downloadUrl: (id: number) => `${API_BASE}/api/documents/${id}/download`,
  },

  images: {
    url: (filename?: string | null) =>
      filename ? `${API_BASE}/api/images/${filename}` : null,
    upload: (kind: ImageKind, id: number, file: File) => {
      const fd = new FormData()
      fd.append("file", file)
      return request<{ image_filename: string }>(`/api/images/${kind}/${id}`, {
        method: "POST",
        body: fd,
      })
    },
    remove: (kind: ImageKind, id: number) =>
      request<void>(`/api/images/${kind}/${id}`, { method: "DELETE" }),
  },
}

export type ImageKind = "announcements" | "events" | "bearers"
