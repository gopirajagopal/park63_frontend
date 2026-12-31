import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import {
  api,
  errorMessage,
  forgetLists,
  type Announcement,
  type Bearer,
  type CommunityEvent,
  type CommunityDocument,
} from "@/lib/api"
import { logOut, useAdmin } from "@/lib/auth"
import { dayAndMonth, formatDate } from "@/lib/format"
import { usePageTitle } from "@/lib/hooks"
import { whatsappLink } from "@/lib/share"
import { ErrorNote } from "@/components/admin/ErrorNote"
import { BackupReminder } from "@/components/admin/BackupReminder"
import { RulesTab } from "@/components/admin/RulesTab"
import { SettingsTab } from "@/components/admin/SettingsTab"
import { useAction } from "@/components/admin/useAction"
import { StoredImage } from "@/components/StoredImage"
import { isPdf, MAX_PAGES } from "@/lib/pdf"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
  BookOpen,
  Building2,
  CalendarDays,
  FileText,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  ExternalLink,
  Settings,
  Users,
} from "lucide-react"

type AdminDocument = CommunityDocument & { is_private: boolean }

async function loadDocuments(): Promise<AdminDocument[]> {
  const [open, restricted] = await Promise.all([api.documents.list(), api.documents.listPrivate()])
  return [
    ...open.map((d) => ({ ...d, is_private: false })),
    ...restricted.map((d) => ({ ...d, is_private: true })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

const CATEGORIES = ["general", "notice", "meeting", "maintenance", "form", "report", "urgent"]

export default function AdminDashboard() {
  usePageTitle("Admin")
  const admin = useAdmin()
  if (admin.status === "loading") {
    return <p className="p-8 text-muted-foreground">Loading…</p>
  }
  if (admin.status !== "allowed") return <Navigate to="/admin/login" replace />
  return <Dashboard email={admin.email} />
}

function Dashboard({ email }: { email: string }) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [events, setEvents] = useState<CommunityEvent[]>([])
  const [documents, setDocuments] = useState<AdminDocument[]>([])
  const [bearers, setBearers] = useState<Bearer[]>([])
  const [error, setError] = useState("")

  const refresh = useCallback(() => {
    forgetLists() // another admin may have changed something
    Promise.all([
      api.announcements.list().then(setAnnouncements),
      api.events.list().then(setEvents),
      loadDocuments().then(setDocuments),
      api.bearers.list().then(setBearers),
    ]).then(
      () => setError(""),
      (e) => setError(errorMessage(e))
    )
  }, [])

  useEffect(refresh, [refresh])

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
            <Button asChild variant="ghost" size="sm">
              <Link to="/" target="_blank">
                <ExternalLink className="mr-1 h-4 w-4" /> View site
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              title={email}
              onClick={() => logOut().catch((e) => setError(errorMessage(e)))}
            >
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

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={Megaphone} label="Announcements" value={announcements.length} />
          <StatCard icon={CalendarDays} label="Events" value={events.length} />
          <StatCard icon={FileText} label="Documents" value={documents.length} />
          <StatCard icon={Users} label="Office Bearers" value={bearers.length} />
        </div>

        <BackupReminder hasContent={announcements.length + events.length + documents.length > 0} />

        <Tabs defaultValue="announcements">
          <div className="-mx-4 overflow-x-auto px-4 pb-1">
            <TabsList className="group-data-horizontal/tabs:h-11">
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
              <TabsTrigger value="rules">
                <BookOpen className="mr-1 h-4 w-4" /> Rules
              </TabsTrigger>
              <TabsTrigger value="settings">
                <Settings className="mr-1 h-4 w-4" /> Settings
              </TabsTrigger>
            </TabsList>
          </div>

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
          <TabsContent value="rules" className="mt-4">
            <RulesTab />
          </TabsContent>
          <TabsContent value="settings" className="mt-4">
            <SettingsTab email={email} onRestored={refresh} />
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
      <CardContent className="flex items-center gap-3">
        <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:flex bg-emerald-700/10 text-emerald-700">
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

function AnnouncementsTab({ items, onChange }: { items: Announcement[]; onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [form, setForm] = useState(emptyAnnouncement)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const { busy: saving, error: saveError, run, clearError } = useAction()
  const [deleting, setDeleting] = useState<Announcement | null>(null)

  function openNew() {
    clearError()
    setEditing(null)
    setForm(emptyAnnouncement)
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }
  function openEdit(a: Announcement) {
    clearError()
    setEditing(a)
    setForm({ title: a.title, content: a.content, category: a.category, is_pinned: a.is_pinned })
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }

  async function save() {
    const image = {
      file: imageFile,
      remove: removeImage,
      currentId: editing?.image_id ?? null,
      currentPages: editing?.pages ?? [],
    }
    if (await run(() => api.announcements.save(editing?.id ?? null, form, image))) {
      setOpen(false)
      onChange()
    }
  }

  async function remove() {
    if (deleting && (await run(() => api.announcements.remove(deleting)))) {
      setDeleting(null)
      onChange()
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Announcements</CardTitle>
          <CardDescription>Notices shown on the homepage</CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> New announcement
        </Button>
      </CardHeader>
      <CardContent>
        <Table className="admin-table">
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
                    {a.image_id && (
                      <StoredImage
                        id={a.image_id}
                        alt=""
                        className="h-10 w-14 rounded border object-cover"
                      />
                    )}
                    <span>{a.title}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="capitalize">
                    {a.category}
                  </Badge>
                </TableCell>
                <TableCell>{a.is_pinned ? "Yes" : "—"}</TableCell>
                <TableCell>{formatDate(a.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="ghost" size="icon-lg">
                    <a
                      href={whatsappLink(a)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Share ${a.title} on WhatsApp`}
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-700" />
                    </a>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Edit ${a.title}`}
                    onClick={() => openEdit(a)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Delete ${a.title}`}
                    onClick={() => {
                      clearError()
                      setDeleting(a)
                    }}
                  >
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
              <Label htmlFor="announcement-title">Title</Label>
              <Input
                id="announcement-title"
                maxLength={200}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="announcement-content">Content</Label>
              <Textarea
                id="announcement-content"
                rows={5}
                maxLength={20000}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </div>
            <div className="flex items-end gap-4">
              <div className="flex-1 space-y-2">
                <Label htmlFor="announcement-category">Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm({ ...form, category: v })}
                >
                  <SelectTrigger id="announcement-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 pb-2">
                <Switch
                  id="announcement-pinned"
                  checked={form.is_pinned}
                  onCheckedChange={(v) => setForm({ ...form, is_pinned: v })}
                />
                <Label htmlFor="announcement-pinned">Pinned</Label>
              </div>
            </div>
            <ImageField
              allowPdf
              existingId={editing?.image_id ?? null}
              file={imageFile}
              removeExisting={removeImage}
              onFileChange={setImageFile}
              onRemoveExisting={setRemoveImage}
            />
          </div>
          <ErrorNote message={saveError} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving || !form.title.trim() || !form.content.trim()}>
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
        busy={saving}
        error={saveError}
      />
    </Card>
  )
}

/* ---------------- Events ---------------- */

const emptyEvent = { title: "", description: "", event_date: "", location: "" }

function EventsTab({ items, onChange }: { items: CommunityEvent[]; onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<CommunityEvent | null>(null)
  const [form, setForm] = useState(emptyEvent)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const { busy: saving, error: saveError, run, clearError } = useAction()
  const [deleting, setDeleting] = useState<CommunityEvent | null>(null)

  function openNew() {
    clearError()
    setEditing(null)
    setForm(emptyEvent)
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }
  function openEdit(e: CommunityEvent) {
    clearError()
    setEditing(e)
    setForm({
      title: e.title,
      description: e.description,
      event_date: e.event_date,
      location: e.location,
    })
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }

  async function save() {
    const image = { file: imageFile, remove: removeImage, currentId: editing?.image_id ?? null }
    if (await run(() => api.events.save(editing?.id ?? null, form, image))) {
      setOpen(false)
      onChange()
    }
  }

  async function remove() {
    if (deleting && (await run(() => api.events.remove(deleting)))) {
      setDeleting(null)
      onChange()
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Events</CardTitle>
          <CardDescription>Community events shown on the homepage</CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> New event
        </Button>
      </CardHeader>
      <CardContent>
        <Table className="admin-table">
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
                    {e.image_id && (
                      <StoredImage
                        id={e.image_id}
                        alt=""
                        className="h-10 w-14 rounded border object-cover"
                      />
                    )}
                    <span>{e.title}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {dayAndMonth(e.event_date).day} {dayAndMonth(e.event_date).month}{" "}
                  {e.event_date.slice(0, 4)}
                </TableCell>
                <TableCell>{e.location || "—"}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Edit ${e.title}`}
                    onClick={() => openEdit(e)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Delete ${e.title}`}
                    onClick={() => {
                      clearError()
                      setDeleting(e)
                    }}
                  >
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
              <Label htmlFor="event-title">Title</Label>
              <Input
                id="event-title"
                maxLength={200}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="event-date">Date</Label>
                <Input
                  id="event-date"
                  type="date"
                  value={form.event_date}
                  onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-location">Location</Label>
                <Input
                  id="event-location"
                  maxLength={200}
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Clubhouse"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-description">Description</Label>
              <Textarea
                id="event-description"
                rows={4}
                maxLength={1000}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <ImageField
              existingId={editing?.image_id ?? null}
              file={imageFile}
              removeExisting={removeImage}
              onFileChange={setImageFile}
              onRemoveExisting={setRemoveImage}
            />
          </div>
          <ErrorNote message={saveError} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={save}
              disabled={saving || !form.title.trim() || !form.event_date.trim()}
            >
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
        busy={saving}
        error={saveError}
      />
    </Card>
  )
}

/* ---------------- Documents ---------------- */

const emptyDocument = { title: "", description: "", category: "general", url: "", is_private: false }
const DRIVE_LINK = /^https:\/\/(drive|docs)\.google\.com\/.+/

function DocumentsTab({ items, onChange }: { items: AdminDocument[]; onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AdminDocument | null>(null)
  const [form, setForm] = useState(emptyDocument)
  const { busy: saving, error: saveError, run, clearError } = useAction()
  const [deleting, setDeleting] = useState<AdminDocument | null>(null)

  function openNew() {
    clearError()
    setEditing(null)
    setForm(emptyDocument)
    setOpen(true)
  }
  function openEdit(d: AdminDocument) {
    clearError()
    setEditing(d)
    setForm({
      title: d.title,
      description: d.description,
      category: d.category,
      url: d.url,
      is_private: d.is_private,
    })
    setOpen(true)
  }

  async function save() {
    const saved = await run(async () => {
      const url = form.url.trim()
      if (!DRIVE_LINK.test(url)) {
        throw new Error(
          "Paste the full link from Google Drive. It starts with https://drive.google.com or https://docs.google.com."
        )
      }
      const { is_private, ...fields } = form
      await api.documents.save(editing, { ...fields, url }, is_private)
    })
    if (saved) {
      setOpen(false)
      onChange()
    }
  }

  async function remove() {
    if (deleting && (await run(() => api.documents.remove(deleting)))) {
      setDeleting(null)
      onChange()
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Documents</CardTitle>
          <CardDescription>
            Links to files in Google Drive (forms, minutes, reports)
          </CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> Add document
        </Button>
      </CardHeader>
      <CardContent>
        <Table className="admin-table">
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Link</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No documents yet.
                </TableCell>
              </TableRow>
            )}
            {items.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="font-medium">
                  {d.is_private && (
                    <Lock className="mr-1 inline h-4 w-4 text-amber-700" aria-label="Private" />
                  )}
                  {d.title}
                </TableCell>
                <TableCell>
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-700 underline-offset-2 hover:underline"
                  >
                    Open
                  </a>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="capitalize">
                    {d.category}
                  </Badge>
                </TableCell>
                <TableCell>{formatDate(d.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Edit ${d.title}`}
                    onClick={() => openEdit(d)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Delete ${d.title}`}
                    onClick={() => {
                      clearError()
                      setDeleting(d)
                    }}
                  >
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
            <DialogTitle>{editing ? "Edit" : "Add"} document</DialogTitle>
            <DialogDescription>
              Upload the file to Google Drive, set who can open it there, then paste its link here.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Switch
                  id="document-private"
                  checked={form.is_private}
                  onCheckedChange={(v) => setForm({ ...form, is_private: v })}
                />
                <Label htmlFor="document-private">Private (needs Google sign-in)</Label>
              </div>
              <p className="text-sm text-muted-foreground">
                {form.is_private
                  ? `Anyone who signs in with a Google account sees this entry, so don't add confidential files. In Drive, set General access to "Anyone with the link" as Viewer and turn off download, print and copy.`
                  : 'Everyone sees this entry. In Drive, set General access to "Anyone with the link" as Viewer.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="document-title">Title</Label>
              <Input
                id="document-title"
                maxLength={200}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="document-description">Description</Label>
              <Input
                id="document-description"
                maxLength={1000}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="document-category">Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm({ ...form, category: v })}
              >
                <SelectTrigger id="document-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="document-url">Google Drive link</Label>
              <Input
                id="document-url"
                type="url"
                placeholder="https://drive.google.com/file/d/…"
                maxLength={1000}
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
              />
            </div>
          </div>
          <ErrorNote message={saveError} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving || !form.title.trim() || !form.url.trim()}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        item={deleting}
        label="document"
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
        busy={saving}
        error={saveError}
      />
    </Card>
  )
}

/* ---------------- Office Bearers ---------------- */

const emptyBearer = { name: "", role: "", bio: "", sort_order: 0 }

function BearersTab({ items, onChange }: { items: Bearer[]; onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Bearer | null>(null)
  const [form, setForm] = useState(emptyBearer)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const { busy: saving, error: saveError, run, clearError } = useAction()
  const [deleting, setDeleting] = useState<Bearer | null>(null)

  function openNew() {
    clearError()
    setEditing(null)
    setForm(emptyBearer)
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }
  function openEdit(b: Bearer) {
    clearError()
    setEditing(b)
    setForm({ name: b.name, role: b.role, bio: b.bio, sort_order: b.sort_order })
    setImageFile(null)
    setRemoveImage(false)
    setOpen(true)
  }

  async function save() {
    const image = { file: imageFile, remove: removeImage, currentId: editing?.image_id ?? null }
    if (await run(() => api.bearers.save(editing?.id ?? null, form, image))) {
      setOpen(false)
      onChange()
    }
  }

  async function remove() {
    if (deleting && (await run(() => api.bearers.remove(deleting)))) {
      setDeleting(null)
      onChange()
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Office Bearers</CardTitle>
          <CardDescription>Committee members shown on the About page</CardDescription>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="mr-1 h-4 w-4" /> Add member
        </Button>
      </CardHeader>
      <CardContent>
        <Table className="admin-table">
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
                    {b.image_id ? (
                      <StoredImage
                        id={b.image_id}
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
                  <Badge variant="secondary" className="capitalize">
                    {b.role}
                  </Badge>
                </TableCell>
                <TableCell>{b.sort_order}</TableCell>
                <TableCell>{formatDate(b.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Edit ${b.name}`}
                    onClick={() => openEdit(b)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`Delete ${b.name}`}
                    onClick={() => {
                      clearError()
                      setDeleting(b)
                    }}
                  >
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
                <Label htmlFor="bearer-name">Name</Label>
                <Input
                  id="bearer-name"
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bearer-role">Role</Label>
                <Input
                  id="bearer-role"
                  maxLength={120}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="e.g. President"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bearer-bio">Writeup</Label>
              <Textarea
                id="bearer-bio"
                rows={4}
                maxLength={3000}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="A short note about the member — responsibilities, block, interests…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bearer-order">Display order</Label>
              <Input
                id="bearer-order"
                type="number"
                value={form.sort_order}
                onChange={(e) =>
                  setForm({ ...form, sort_order: Math.trunc(Number(e.target.value)) || 0 })
                }
                className="w-28"
              />
            </div>
            <ImageField
              existingId={editing?.image_id ?? null}
              file={imageFile}
              removeExisting={removeImage}
              onFileChange={setImageFile}
              onRemoveExisting={setRemoveImage}
            />
          </div>
          <ErrorNote message={saveError} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving || !form.name.trim() || !form.role.trim()}>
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
        busy={saving}
        error={saveError}
      />
    </Card>
  )
}

/* ---------------- Shared ---------------- */

function ImageField({
  allowPdf = false,
  existingId,
  file,
  removeExisting,
  onFileChange,
  onRemoveExisting,
}: {
  allowPdf?: boolean
  existingId: string | null
  file: File | null
  removeExisting: boolean
  onFileChange: (f: File | null) => void
  onRemoveExisting: (v: boolean) => void
}) {
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file || isPdf(file)) return setPreview(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const showExisting = !file && !removeExisting && existingId
  return (
    <div className="space-y-2">
      <Label htmlFor="photo">{allowPdf ? "Photo or PDF (optional)" : "Photo (optional)"}</Label>
      {(preview || showExisting) && (
        <div className="flex items-center gap-3">
          {preview ? (
            <img src={preview} alt="Preview" className="h-20 w-32 rounded-md border object-cover" />
          ) : (
            <StoredImage
              id={existingId!}
              alt="Current photo"
              className="h-20 w-32 rounded-md border object-cover"
            />
          )}
          {showExisting && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onRemoveExisting(true)}>
              Remove image
            </Button>
          )}
        </div>
      )}
      <Input
        id="photo"
        type="file"
        accept={allowPdf ? "image/*,application/pdf,.pdf" : "image/*"}
        onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
      />
      <p className="text-xs text-muted-foreground">
        {allowPdf
          ? `A phone photo is fine. A PDF can have up to ${MAX_PAGES} pages. Residents see its pages in the notice.`
          : "A phone photo is fine. It is made smaller automatically."}
      </p>
    </div>
  )
}

function ConfirmDelete({
  item,
  label,
  onCancel,
  onConfirm,
  busy,
  error,
}: {
  item: { title: string } | null
  label: string
  onCancel: () => void
  onConfirm: () => void
  busy: boolean
  error: string
}) {
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {label}?</DialogTitle>
          <DialogDescription>
            This will permanently delete "{item?.title}". This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <ErrorNote message={error} />
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={busy}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
