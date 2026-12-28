import { useCallback, useState } from "react"
import { api, type ContactInfo } from "@/lib/api"
import { formatDateTime } from "@/lib/format"
import { useLoad } from "@/lib/hooks"
import { ErrorNote } from "@/components/admin/ErrorNote"
import { useAction } from "@/components/admin/useAction"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Download, Loader2, Trash2, Upload } from "lucide-react"

export function SettingsTab({ email, onRestored }: { email: string; onRestored: () => void }) {
  const [version, setVersion] = useState(0)
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ContactCard key={version} />
      <PeopleCard
        source={api.admins}
        title="Admins"
        label="admin"
        you={email}
        description="Each person signs in with their own Google account. Remove them here when they leave the committee."
      />
      <PeopleCard
        source={api.readers}
        title="Readers of private documents"
        label="reader"
        description="They see the titles and links of private documents such as SOPs. Share each file with them in Google Drive too, and remove them in both places."
      />
      <HistoryCard />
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

const EMAIL = /^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/

function PeopleCard({
  source,
  title,
  description,
  label,
  you,
}: {
  source: typeof api.admins
  title: string
  description: string
  label: string
  /** The signed-in admin, who can't remove themselves. */
  you?: string
}) {
  const { data, error: loadError, reload } = useLoad(source.list)
  const [text, setText] = useState("")
  const [removing, setRemoving] = useState<string | null>(null)
  const { busy, error, run } = useAction()
  const inputId = `new-${label}`

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const added = await run(async () => {
      const emails = text.toLowerCase().split(/[\s,;]+/).filter(Boolean)
      const wrong = emails.find((email) => !EMAIL.test(email))
      if (wrong) throw new Error(`"${wrong}" is not an email address.`)
      const fresh = emails.filter((email) => !data?.includes(email))
      if (!fresh.length) throw new Error("Already on the list.")
      await source.add(fresh)
    })
    if (added) {
      setText("")
      reload()
    }
  }

  async function remove(email: string) {
    if (await run(() => source.remove(email))) reload()
    setRemoving(null)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ErrorNote message={loadError || error} />
        {loadError && (
          <Button variant="outline" onClick={reload}>
            Try again
          </Button>
        )}
        {data?.length === 0 && <p className="text-muted-foreground">Nobody added yet.</p>}
        {!!data?.length && (
          <ul className="max-h-80 divide-y overflow-y-auto rounded-lg border">
            {data.map((email) => (
              <li key={email} className="flex min-h-12 items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0 break-all">{email}</span>
                {email === you ? (
                  <span className="shrink-0 text-muted-foreground">You</span>
                ) : removing === email ? (
                  <span className="flex shrink-0 gap-2">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={busy}
                      onClick={() => remove(email)}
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
                    aria-label={`Remove ${label} ${email}`}
                    onClick={() => setRemoving(email)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={add} className="space-y-2">
          <Label htmlFor={inputId}>Add {label}s by Google email</Label>
          <Textarea
            id={inputId}
            rows={2}
            required
            placeholder="One or more emails, separated by commas or new lines"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" disabled={busy || !data}>
            Add {label}s
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

const HISTORY_PAGE = 20

function HistoryCard() {
  const [max, setMax] = useState(HISTORY_PAGE)
  const load = useCallback(() => api.history.list(max + 1), [max])
  const { data, error, reload } = useLoad(load)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Change history</CardTitle>
        <CardDescription>What admins changed on this site, latest first.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ErrorNote message={error} />
        {data?.length === 0 && <p className="text-muted-foreground">No changes yet.</p>}
        <ul className="max-h-96 divide-y overflow-y-auto">
          {data?.slice(0, max).map((h) => (
            <li key={h.id} className="py-2">
              <div className="break-words">
                {h.action}
                {h.item && <b className="font-medium">: {h.item}</b>}
              </div>
              <div className="text-sm break-all text-muted-foreground">
                {formatDateTime(h.at)}, {h.by}
              </div>
            </li>
          ))}
        </ul>
        <div className="flex gap-3">
          <Button variant="outline" onClick={reload}>
            Refresh
          </Button>
          {(data?.length ?? 0) > max && (
            <Button variant="outline" onClick={() => setMax(max + HISTORY_PAGE)}>
              Show older
            </Button>
          )}
        </div>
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
      await api.backup.markDone()
      setMessage("Backup downloaded. Keep it in a private folder of the association's Google Drive.")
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
          notices, events, office bearers, photos, contact details, document links and the reader
          list, but not the files in Google Drive, the admin list or the change history. It includes
          private titles and emails, so keep it private.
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
