import { useState } from "react"
import { api, type ContactInfo } from "@/lib/api"
import { useLoad } from "@/lib/hooks"
import { ErrorNote } from "@/components/admin/ErrorNote"
import { useAction } from "@/components/admin/useAction"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Download, Loader2, Trash2, Upload } from "lucide-react"

export function SettingsTab({ email, onRestored }: { email: string; onRestored: () => void }) {
  const [version, setVersion] = useState(0)
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ContactCard key={version} />
      <AdminsCard email={email} />
      <BackupCard
        onRestored={() => {
          setVersion((v) => v + 1)
          onRestored()
        }}
      />
    </div>
  )
}

const CONTACT_FIELDS: {
  key: keyof ContactInfo
  label: string
  max: number
  type?: string
  hint?: string
}[] = [
  { key: "address", label: "Address", max: 300 },
  { key: "phone", label: "Phone", max: 30, type: "tel" },
  { key: "email", label: "Email", max: 120, type: "email" },
  { key: "office_hours", label: "Office hours", max: 120, hint: "e.g. Mon to Sat, 10 AM to 6 PM" },
]

function ContactCard() {
  const { data, error: loadError, reload } = useLoad(api.contact.get)
  const [edited, setForm] = useState<ContactInfo | null>(null)
  const form = edited ?? data
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaved(false)
    const trimmed = Object.fromEntries(
      Object.entries(form!).map(([k, v]) => [k, v.trim()])
    ) as unknown as ContactInfo
    if (await run(() => api.contact.save(trimmed))) setSaved(true)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contact details</CardTitle>
        <CardDescription>
          Shown on the Contact page and at the bottom of every page. Empty ones are hidden.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loadError ? (
          <div className="space-y-3">
            <ErrorNote message={loadError} />
            <Button variant="outline" onClick={reload}>
              Try again
            </Button>
          </div>
        ) : !form ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {CONTACT_FIELDS.map((f) => (
              <div key={f.key} className="space-y-2">
                <Label htmlFor={`contact-${f.key}`}>{f.label}</Label>
                <Input
                  id={`contact-${f.key}`}
                  type={f.type ?? "text"}
                  maxLength={f.max}
                  placeholder={f.hint}
                  value={form[f.key]}
                  onChange={(e) => {
                    setSaved(false)
                    setForm({ ...form, [f.key]: e.target.value })
                  }}
                />
              </div>
            ))}
            <ErrorNote message={error} />
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save contact details
              </Button>
              {saved && (
                <span role="status" className="text-emerald-700">
                  Saved
                </span>
              )}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

function AdminsCard({ email }: { email: string }) {
  const { data, error: loadError, reload } = useLoad(api.admins.list)
  const [newEmail, setNewEmail] = useState("")
  const [removing, setRemoving] = useState<string | null>(null)
  const { busy, error, run } = useAction()

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const added = await run(async () => {
      if (data?.includes(newEmail.trim().toLowerCase())) {
        throw new Error("This person is already an admin.")
      }
      await api.admins.add(newEmail)
    })
    if (added) {
      setNewEmail("")
      reload()
    }
  }

  async function remove(admin: string) {
    if (await run(() => api.admins.remove(admin))) reload()
    setRemoving(null)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Admins</CardTitle>
        <CardDescription>
          Each person signs in with their own Google account. Remove them here when they leave the
          committee.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ErrorNote message={loadError || error} />
        {loadError && (
          <Button variant="outline" onClick={reload}>
            Try again
          </Button>
        )}
        <ul className="divide-y rounded-lg border">
          {(data ?? []).map((admin) => (
            <li key={admin} className="flex min-h-12 items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 break-all">{admin}</span>
              {admin === email ? (
                <span className="shrink-0 text-muted-foreground">You</span>
              ) : removing === admin ? (
                <span className="flex shrink-0 gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={busy}
                    onClick={() => remove(admin)}
                  >
                    Remove
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setRemoving(null)}>
                    Keep
                  </Button>
                </span>
              ) : (
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={`Remove ${admin}`}
                  onClick={() => setRemoving(admin)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </li>
          ))}
        </ul>
        <form onSubmit={add} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-52 space-y-2">
            <Label htmlFor="new-admin">Add an admin by Google email</Label>
            <Input
              id="new-admin"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={busy}>
            Add admin
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function BackupCard({ onRestored }: { onRestored: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState("")
  const { busy, error, run } = useAction()

  async function download() {
    setMessage("")
    await run(async () => {
      const backup = await api.backup.create()
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(backup)], { type: "application/json" })
      )
      const link = document.createElement("a")
      link.href = url
      link.download = `park63-backup-${backup.created_at.slice(0, 10)}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setMessage("Backup downloaded. Keep it in the association's Google Drive.")
    })
  }

  async function restore() {
    setMessage("")
    await run(async () => {
      const count = await api.backup.restore(await file!.text())
      setMessage(`Restored ${count} records.`)
      setFile(null)
      onRestored()
    })
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Backup</CardTitle>
        <CardDescription>
          Google's free plan has no automatic backups, so download one every month. It holds
          notices, events, office bearers, document links, photos and contact details, but not the
          files in Google Drive or the admin list.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={download} disabled={busy}>
          {busy ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-1 h-4 w-4" />
          )}
          Download backup
        </Button>
        <div className="space-y-2">
          <Label htmlFor="restore-file">Restore from a backup file</Label>
          <div className="flex flex-wrap gap-3">
            <Input
              id="restore-file"
              key={file ? "chosen" : "empty"}
              type="file"
              accept="application/json,.json"
              className={file ? "hidden" : "max-w-sm"}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && (
              <div className="space-y-3">
                <p>
                  Restore <b className="break-all">{file.name}</b>? Items in the file replace the
                  current versions. Items added since then are kept.
                </p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setFile(null)} disabled={busy}>
                    Cancel
                  </Button>
                  <Button onClick={restore} disabled={busy}>
                    <Upload className="mr-1 h-4 w-4" /> Restore
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
        <ErrorNote message={error} />
        {message && (
          <p role="status" className="text-emerald-700">
            {message}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
