import { useState } from "react"
import { api, type AssistantSettings } from "@/lib/api"
import { useLoad } from "@/lib/hooks"
import { ErrorNote } from "@/components/admin/ErrorNote"
import { useAction } from "@/components/admin/useAction"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Loader2, Trash2, Upload } from "lucide-react"

export function RulesTab() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <RulesCard />
      <AiCard />
    </div>
  )
}

function RulesCard() {
  const { data, error: loadError, loading, reload } = useLoad(api.rules.get)
  const { busy, error, run } = useAction()
  const [done, setDone] = useState("")
  const [confirming, setConfirming] = useState(false)

  async function load(file: File | undefined) {
    if (!file) return
    setDone("")
    let count = 0
    if (await run(async () => (count = await api.rules.load(await file.text())))) {
      setDone(`Loaded ${count} rules. They are now on the site.`)
      reload()
    }
  }
  async function remove() {
    setDone("")
    if (await run(api.rules.remove)) {
      setDone("The rules are no longer on the site.")
      setConfirming(false)
      reload()
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Community rules</CardTitle>
        <CardDescription>
          "Ask Park63" answers from these. Anyone who opens the site can read them.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ErrorNote message={error || loadError} />
        <p className="text-sm">
          {loading ? "Loading…" : data ? `${data.rules.length} rules on the site, updated ${data.updated}.` : "No rules on the site yet."}
        </p>
        {done && <p role="status" className="text-sm text-emerald-700">{done}</p>}
        <div className="flex flex-wrap gap-2">
          <Button asChild size="lg" aria-disabled={busy}>
            <label className={busy ? "pointer-events-none opacity-50" : "cursor-pointer"}>
              {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
              {data ? "Replace with a rules file" : "Load a rules file"}
              <input
                id="rules-file"
                type="file"
                accept=".json,application/json"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ""
                  void load(file)
                }}
              />
            </label>
          </Button>
          {data && !confirming && (
            <Button size="lg" variant="outline" disabled={busy} onClick={() => setConfirming(true)}>
              <Trash2 className="mr-1 h-4 w-4" /> Remove from site
            </Button>
          )}
          {data && confirming && (
            <>
              <Button size="lg" variant="destructive" disabled={busy} onClick={remove}>Yes, remove all rules</Button>
              <Button size="lg" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Cancel</Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function AiCard() {
  const { data, error: loadError } = useLoad(api.assistant.get)
  const [edited, setEdited] = useState<AssistantSettings | null>(null)
  const { busy, error, run } = useAction()
  const [saved, setSaved] = useState(false)
  const form = edited ?? data
  const change = (part: Partial<AssistantSettings>) => {
    if (form) setEdited({ ...form, ...part })
    setSaved(false)
  }
  const incomplete = !form || (form.ai_on && !form.site_key.trim()) || !/^[a-z0-9.-]{1,60}$/.test(form.model.trim())

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI answers</CardTitle>
        <CardDescription>
          When off, the chat finds the closest rules by their words. When on, Google's AI writes a direct
          answer from the rules and the public pages. Set it up first: see docs/SETUP.md, "AI answers".
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!form || incomplete) return
            const clean = { ...form, site_key: form.site_key.trim(), model: form.model.trim() }
            if (await run(() => api.assistant.save(clean))) {
              setEdited(clean)
              setSaved(true)
            }
          }}
        >
          <ErrorNote message={error || loadError} />
          <div className="flex items-center gap-3">
            <Switch id="ai-on" checked={form?.ai_on ?? false} disabled={!form} onCheckedChange={(on) => change({ ai_on: on })} />
            <Label htmlFor="ai-on">Use AI answers</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ai-key">reCAPTCHA site key</Label>
            <Input id="ai-key" maxLength={100} value={form?.site_key ?? ""} disabled={!form} onChange={(e) => change({ site_key: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ai-model">Gemini model</Label>
            <Input id="ai-model" maxLength={60} value={form?.model ?? ""} disabled={!form} onChange={(e) => change({ model: e.target.value })} />
          </div>
          <div className="flex items-center gap-3">
            <Button size="lg" type="submit" disabled={busy || incomplete}>
              {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} Save
            </Button>
            {saved && <span role="status" className="text-sm text-emerald-700">Saved</span>}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
