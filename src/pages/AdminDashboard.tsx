import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  api,
  setToken,
  type Announcement,
  type Bearer,
  type CommunityEvent,
  type CommunityDocument,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Building2,
  CalendarDays,
  FileText,
  Loader2,
  LogOut,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  ExternalLink,
  Users,
} from "lucide-react"

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const CATEGORIES = ["general", "notice", "meeting", "maintenance", "form", "report", "urgent"]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [events, setEvents] = useState<CommunityEvent[]>([])
  const [documents, setDocuments] = useState<CommunityDocument[]>([])
  const [bearers, setBearers] = useState<Bearer[]>([])
  const [error, setError] = useState("")

  const refresh = useCallback(() => {
    api.announcements.list().then(setAnnouncements).catch((e) => setError(e.message))
    api.events.list().then(setEvents).catch((e) => setError(e.message))
    api.documents.list().then(setDocuments).catch((e) => setError(e.message))
    api.bearers.list().then(setBearers).catch((e) => setError(e.message))
  }, [])

  useEffect(refresh, [refresh])

  function logout() {
    setToken(null)
    navigate("/admin/login")
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-700 text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <span className="font-bold">Park63 Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/" target="_blank">
              <Button variant="ghost" size="sm">
                <ExternalLink className="mr-1 h-4 w-4" /> View site
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="mr-1 h-4 w-4" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {error && (
          <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Megaphone} label="Announcements" value={announcements.length} />
          <StatCard icon={CalendarDays} label="Events" value={events.length} />
          <StatCard icon={FileText} label="Documents" value={documents.length} />
          <StatCard icon={Users} label="Office Bearers" value={bearers.length} />
        </div>

        <Tabs defaultValue="announcements">
          <TabsList>
            <TabsTrigger value="announcements">
              <Megaphone className="mr-1 h-4 w-4" /> Announcements
            </TabsTrigger>
            <TabsTrigger value="events">
              <CalendarDays className="mr-1 h-4 w-4" /> Events
            </TabsTrigger>
            <TabsTrigger value="documents">
              <FileText className="mr-1 h-4 w-4" /> Documents
            </TabsTrigger>
            <TabsTrigger value="bearers">
              <Users className="mr-1 h-4 w-4" /> Office Bearers
            </TabsTrigger>
          </TabsList>

          <TabsContent value="announcements" className="mt-4">
            <AnnouncementsTab items={announcements} onChange={refresh} />
          </TabsContent>
          <TabsContent value="events" className="mt-4">
            <EventsTab items={events} onChange={refresh} />
          </TabsContent>
          <TabsContent value="documents" className="mt-4">
            <DocumentsTab items={documents} onChange={refresh} />
          </TabsContent>
          <TabsContent value="bearers" className="mt-4">
            <BearersTab items={bearers} onChange={refresh} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: number
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700/10 text-emerald-700">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-2xl font-bold">{value}</div>
          <div className="text-sm text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
  )
}

/* ---------------- Announcements ---------------- */

const emptyAnnouncement = { title: "", content: "", category: "general", is_pinned: false }

function AnnouncementsTab({
  items,
  onChange,
}: {
  items: Announcement[]
  onChange: () => void
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [form, setForm] = useState(emptyAnnouncement)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<Announcement | null>(null)

  function openNew() {
    setEditing(null)
    setForm(emptyAnnouncement)
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }
  function openEdit(a: Announcement) {
    setEditing(a)
    setForm({ title: a.title, content: a.content, category: a.category, is_pinned: a.is_pinned })
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }

  async function save() {
    setSaving(true)
    try {
      const saved = editing
        ? await api.announcements.update(editing.id, form)
        : await api.announcements.create(form)
      if (imageFile) {
        await api.images.upload("announcements", saved.id, imageFile)
      } else if (removeImage && editing?.image_filename) {
        await api.images.remove("announcements", editing.id)
      }
      setOpen(false)
      onChange()
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!deleting) return
    await api.announcements.remove(deleting.id)
    setDeleting(null)
    onChange()
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Announcements</CardTitle>
          <CardDescription>Notices shown on the homepage</CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> New announcement
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Pinned</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No announcements yet.
                </TableCell>
              </TableRow>
            )}
            {items.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-3">
                    {a.image_filename && (
                      <img
                        src={api.images.url(a.image_filename)!}
                        alt=""
                        className="h-10 w-14 rounded border object-cover"
                      />
                    )}
                    <span>{a.title}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="capitalize">{a.category}</Badge>
                </TableCell>
                <TableCell>{a.is_pinned ? "Yes" : "—"}</TableCell>
                <TableCell>{fmt(a.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(a)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleting(a)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit" : "New"} announcement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea rows={5} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <div className="flex items-end gap-4">
              <div className="flex-1 space-y-2">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 pb-2">
                <Switch checked={form.is_pinned} onCheckedChange={(v) => setForm({ ...form, is_pinned: v })} />
                <Label>Pinned</Label>
              </div>
            </div>
            <ImageField
              existingUrl={editing ? api.images.url(editing.image_filename) : null}
              file={imageFile}
              removeExisting={removeImage}
              onFileChange={setImageFile}
              onRemoveExisting={setRemoveImage}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !form.title || !form.content}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        item={deleting}
        label="announcement"
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
      />
    </Card>
  )
}

/* ---------------- Events ---------------- */

const emptyEvent = { title: "", description: "", event_date: "", location: "" }

function EventsTab({
  items,
  onChange,
}: {
  items: CommunityEvent[]
  onChange: () => void
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<CommunityEvent | null>(null)
  const [form, setForm] = useState(emptyEvent)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<CommunityEvent | null>(null)

  function openNew() {
    setEditing(null)
    setForm(emptyEvent)
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }
  function openEdit(e: CommunityEvent) {
    setEditing(e)
    setForm({ title: e.title, description: e.description, event_date: e.event_date, location: e.location })
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }

  async function save() {
    setSaving(true)
    try {
      const saved = editing
        ? await api.events.update(editing.id, form)
        : await api.events.create(form)
      if (imageFile) {
        await api.images.upload("events", saved.id, imageFile)
      } else if (removeImage && editing?.image_filename) {
        await api.images.remove("events", editing.id)
      }
      setOpen(false)
      onChange()
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!deleting) return
    await api.events.remove(deleting.id)
    setDeleting(null)
    onChange()
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Events</CardTitle>
          <CardDescription>Community events shown on the homepage</CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> New event
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No events yet.
                </TableCell>
              </TableRow>
            )}
            {items.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-3">
                    {e.image_filename && (
                      <img
                        src={api.images.url(e.image_filename)!}
                        alt=""
                        className="h-10 w-14 rounded border object-cover"
                      />
                    )}
                    <span>{e.title}</span>
                  </div>
                </TableCell>
                <TableCell>{fmt(e.event_date)}</TableCell>
                <TableCell>{e.location || "—"}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(e)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleting(e)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit" : "New"} event</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Clubhouse" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <ImageField
              existingUrl={editing ? api.images.url(editing.image_filename) : null}
              file={imageFile}
              removeExisting={removeImage}
              onFileChange={setImageFile}
              onRemoveExisting={setRemoveImage}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !form.title || !form.event_date}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        item={deleting}
        label="event"
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
      />
    </Card>
  )
}

/* ---------------- Documents ---------------- */

function DocumentsTab({
  items,
  onChange,
}: {
  items: CommunityDocument[]
  onChange: () => void
}) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("general")
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<CommunityDocument | null>(null)

  function openNew() {
    setTitle("")
    setDescription("")
    setCategory("general")
    setFile(null)
    setOpen(true)
  }

  async function save() {
    if (!file) return
    setSaving(true)
    try {
      await api.documents.upload({ title, description, category, file })
      setOpen(false)
      onChange()
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!deleting) return
    await api.documents.remove(deleting.id)
    setDeleting(null)
    onChange()
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Files residents can download (forms, minutes, reports)</CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> Upload document
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>File</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Uploaded</TableHead>
              <TableHead className="w-16 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No documents yet.
                </TableCell>
              </TableRow>
            )}
            {items.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="font-medium">{d.title}</TableCell>
                <TableCell>
                  <a
                    href={api.documents.downloadUrl(d.id)}
                    className="text-emerald-700 underline-offset-2 hover:underline"
                  >
                    {d.original_filename}
                  </a>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="capitalize">{d.category}</Badge>
                </TableCell>
                <TableCell>{fmtSize(d.file_size)}</TableCell>
                <TableCell>{fmt(d.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => setDeleting(d)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload document</DialogTitle>
            <DialogDescription>PDF, images, or office files up to 25 MB.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>File</Label>
              <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !title || !file}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        item={deleting}
        label="document"
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
      />
    </Card>
  )
}

/* ---------------- Office Bearers ---------------- */

const emptyBearer = { name: "", role: "", bio: "", sort_order: 0 }

function BearersTab({
  items,
  onChange,
}: {
  items: Bearer[]
  onChange: () => void
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Bearer | null>(null)
  const [form, setForm] = useState(emptyBearer)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<Bearer | null>(null)

  function openNew() {
    setEditing(null)
    setForm(emptyBearer)
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }
  function openEdit(b: Bearer) {
    setEditing(b)
    setForm({ name: b.name, role: b.role, bio: b.bio, sort_order: b.sort_order })
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }

  async function save() {
    setSaving(true)
    try {
      const saved = editing
        ? await api.bearers.update(editing.id, form)
        : await api.bearers.create(form)
      if (imageFile) {
        await api.images.upload("bearers", saved.id, imageFile)
      } else if (removeImage && editing?.image_filename) {
        await api.images.remove("bearers", editing.id)
      }
      setOpen(false)
      onChange()
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!deleting) return
    await api.bearers.remove(deleting.id)
    setDeleting(null)
    onChange()
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Office Bearers</CardTitle>
          <CardDescription>
            Committee members shown on the About page
          </CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> Add member
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No office bearers added yet.
                </TableCell>
              </TableRow>
            )}
            {items.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-3">
                    {b.image_filename ? (
                      <img
                        src={api.images.url(b.image_filename)!}
                        alt=""
                        className="h-10 w-10 rounded-full border object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700/10 font-semibold text-emerald-800">
                        {b.name.charAt(0)}
                      </div>
                    )}
                    <span>{b.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="capitalize">{b.role}</Badge>
                </TableCell>
                <TableCell>{b.sort_order}</TableCell>
                <TableCell>{fmt(b.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(b)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleting(b)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit" : "Add"} office bearer</DialogTitle>
            <DialogDescription>
              Name, role, photo and a short writeup shown on the About page.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g. President" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Writeup</Label>
              <Textarea
                rows={4}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="A short note about the member — responsibilities, block, interests…"
              />
            </div>
            <div className="space-y-2">
              <Label>Display order</Label>
              <Input
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })}
                className="w-28"
              />
            </div>
            <ImageField
              existingUrl={editing ? api.images.url(editing.image_filename) : null}
              file={imageFile}
              removeExisting={removeImage}
              onFileChange={setImageFile}
              onRemoveExisting={setRemoveImage}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !form.name || !form.role}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        item={deleting ? { title: deleting.name } : null}
        label="member"
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
      />
    </Card>
  )
}

/* ---------------- Shared ---------------- */

function ImageField({
  existingUrl,
  file,
  removeExisting,
  onFileChange,
  onRemoveExisting,
}: {
  existingUrl: string | null
  file: File | null
  removeExisting: boolean
  onFileChange: (f: File | null) => void
  onRemoveExisting: (v: boolean) => void
}) {
  const preview = file
    ? URL.createObjectURL(file)
    : removeExisting
      ? null
      : existingUrl
  return (
    <div className="space-y-2">
      <Label>Image (optional)</Label>
      {preview && (
        <div className="flex items-center gap-3">
          <img
            src={preview}
            alt="preview"
            className="h-20 w-32 rounded-md border object-cover"
          />
          {existingUrl && !file && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onRemoveExisting(true)}
            >
              Remove image
            </Button>
          )}
        </div>
      )}
      <Input
        type="file"
        accept="image/*"
        onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
      />
      <p className="text-xs text-muted-foreground">
        JPEG, PNG, WebP or GIF, up to 10 MB.
      </p>
    </div>
  )
}

function ConfirmDelete({
  item,
  label,
  onCancel,
  onConfirm,
}: {
  item: { title: string } | null
  label: string
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {label}?</DialogTitle>
          <DialogDescription>
            This will permanently delete "{item?.title}". This action cannot be
            undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button variant="destructive" onClick={onConfirm}>Delete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
