import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { api, errorMessage } from "@/lib/api"
import {
  announcementSources,
  citedSources,
  documentSources,
  eventSources,
  instructions,
  REF,
  ruleSource,
  search,
  type Message,
  type Rule,
  type SiteContent,
  type Source,
} from "@/lib/assistant"
import { useLoad } from "@/lib/hooks"
import { RuleCard, SourcePictures } from "@/components/RuleCard"
import { Button } from "@/components/ui/button"
import { ChevronLeft, Loader2, RotateCcw, Send, Square, X } from "lucide-react"

async function loadContent() {
  const [register, settings, announcements, events, documents] = await Promise.all([
    api.rules.get(),
    api.assistant.get(),
    api.announcements.list(15),
    api.events.upcoming(10),
    api.documents.list(),
  ])
  const content: SiteContent = { register, announcements, events, documents }
  return { content, settings }
}

const EXAMPLES = [
  "Can my guest park overnight?",
  "What are the pool timings?",
  "What is the penalty for wrong parking?",
  "Can workers drill on Sunday?",
]

export default function Assistant({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, error, reload } = useLoad(loadContent)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState("")
  const [answering, setAnswering] = useState<string | null>(null)
  const [browsing, setBrowsing] = useState(false)
  const [pictures, setPictures] = useState<Rule["images"] | null>(null)
  const request = useRef<AbortController | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const latest = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])
  useEffect(() => {
    latest.current?.scrollIntoView({ block: "start" })
  }, [messages.length])
  useEffect(() => () => request.current?.abort(), [])

  const content = data?.content
  const aiOn = Boolean(data?.settings.ai_on && data.settings.site_key)

  function reply(question: string, text: string, sources: Source[]) {
    setMessages((m) => [
      ...m,
      { role: "user", text: question, sources: [] },
      { role: "assistant", text, sources },
    ])
  }

  function byWords(c: SiteContent, question: string) {
    const sources = search(c, question)
    return {
      sources,
      text: sources.length
        ? "These look closest to your question. Please read them to check that they fit."
        : "I could not find anything on that. Try other words, browse the rules, or ask the FM Helpdesk.",
    }
  }

  async function ask(text: string) {
    const question = text.trim()
    if (!question || !data || answering !== null) return
    setDraft("")
    if (!aiOn) {
      const found = byWords(data.content, question)
      return reply(question, found.text, found.sources)
    }
    const mine = new AbortController()
    request.current = mine
    const before = messages
    setMessages((m) => [...m, { role: "user", text: question, sources: [] }])
    setAnswering("")
    let soFar = ""
    let answer: Omit<Message, "role">
    try {
      const { askAI } = await import("@/lib/ai")
      const today = new Date().toLocaleDateString("en-IN", {
        dateStyle: "full",
        timeZone: "Asia/Kolkata",
      })
      const full = await askAI(
        data.settings,
        instructions(data.content, today),
        before,
        question,
        (t) => {
          if (request.current !== mine) return
          soFar = t
          setAnswering(t)
        },
        mine.signal
      )
      const sources = citedSources(data.content, full)
      // Drop references to things that don't exist.
      const text = full.replace(/ ?\[(P63-\d\d|[AED]\d{1,3})\]/g, (all, ref) =>
        sources.some((x) => x.ref === ref) ? all : ""
      )
      answer = { text, sources }
    } catch {
      if (mine.signal.aborted) {
        answer = {
          text: `${soFar}\n\nStopped.`.trim(),
          sources: citedSources(data.content, soFar),
        }
      } else {
        const found = byWords(data.content, question)
        answer = { ...found, text: `The AI answer is not available right now. ${found.text}` }
      }
    }
    if (request.current !== mine) return // a new chat was started meanwhile
    request.current = null
    setAnswering(null)
    setMessages((m) => [...m, { role: "assistant", ...answer }])
  }

  function startAgain() {
    const running = request.current
    request.current = null
    running?.abort()
    setAnswering(null)
    setMessages([])
    setBrowsing(false)
  }

  const lists: { label: string; none: string; sources: Source[] }[] = content
    ? [
        { label: "Upcoming events", none: "No upcoming events are listed.", sources: eventSources(content) },
        { label: "Latest announcements", none: "There are no announcements yet.", sources: announcementSources(content).slice(0, 5) },
        { label: "Documents", none: "No documents are published yet.", sources: documentSources(content).slice(0, 10) },
      ]
    : []

  return (
    <div
      role="dialog"
      aria-label="Ask Park63"
      hidden={!open}
      onKeyDown={(e) => e.key === "Escape" && !pictures && onClose()}
      className="fixed inset-0 z-50 flex flex-col bg-background text-foreground shadow-2xl [&[hidden]]:hidden sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(680px,calc(100dvh-2rem))] sm:w-[420px] sm:overflow-hidden sm:rounded-2xl sm:border"
    >
      <div className="flex items-center gap-1 bg-emerald-800 py-2 pr-2 pl-4 text-white">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Ask Park63</div>
          <div className="text-xs text-emerald-100">Rules, notices, events and documents</div>
        </div>
        <button className="rounded-full p-2.5 hover:bg-white/15" aria-label="New chat" title="New chat" onClick={startAgain}>
          <RotateCcw className="h-5 w-5" />
        </button>
        <button className="rounded-full p-2.5 hover:bg-white/15" aria-label="Close" onClick={onClose}>
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 text-[15px] leading-relaxed" aria-live="polite">
        {error ? (
          <div className="space-y-3">
            <p>{error}</p>
            <Button variant="outline" onClick={reload}>Try again</Button>
          </div>
        ) : !content ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : browsing && content.register ? (
          <RuleTopics
            rules={content.register.rules}
            onBack={() => setBrowsing(false)}
            onPick={(r) => {
              setBrowsing(false)
              reply(r.topic, `Here is the rule on ${r.topic}.`, [ruleSource(r)])
            }}
          />
        ) : (
          <>
            {messages.length === 0 && (
              <div className="space-y-4">
                <p>What would you like to know?</p>
                {content.register && (
                  <div className="grid gap-2">
                    {EXAMPLES.map((q) => (
                      <button key={q} onClick={() => ask(q)} className="rounded-xl bg-emerald-50 px-4 py-3 text-left text-emerald-950 hover:bg-emerald-100">
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} ref={i >= messages.length - 2 ? latest : undefined} className="ml-auto w-fit max-w-[85%] scroll-mt-4 rounded-2xl rounded-br-sm bg-emerald-800 px-4 py-2 break-words whitespace-pre-wrap text-white">
                  {m.text}
                </div>
              ) : (
                <div key={i} className="space-y-3">
                  <AnswerText text={m.text} />
                  {m.sources.map((s, n) => (
                    <SourceItem key={s.ref} source={s} open={n === 0 && !/\[/.test(m.text)} onPictures={setPictures} onLeave={onClose} />
                  ))}
                </div>
              )
            )}
            {answering !== null &&
              (answering ? (
                <AnswerText text={answering} />
              ) : (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Looking that up…
                </p>
              ))}
          </>
        )}
      </div>

      {content && !browsing && (
        <div className="flex gap-2 overflow-x-auto border-t px-4 pt-3 pb-1">
          {content.register && <Chip onClick={() => setBrowsing(true)}>Browse rules</Chip>}
          {lists.map((l) => (
            <Chip
              key={l.label}
              disabled={answering !== null}
              onClick={() => reply(l.label, l.sources.length ? "Here is what is on the site." : l.none, l.sources)}
            >
              {l.label}
            </Chip>
          ))}
        </div>
      )}

      <form
        className="space-y-2 p-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault()
          if (answering !== null) request.current?.abort()
          else {
            setBrowsing(false)
            void ask(draft).catch((err) => console.error(errorMessage(err)))
          }
        }}
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            aria-label="Your question"
            rows={1}
            maxLength={600}
            value={draft}
            placeholder="Type your question"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                if (answering === null) e.currentTarget.form?.requestSubmit()
              }
            }}
            className="field-sizing-content max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-xl border bg-background px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-emerald-700/40"
          />
          <button
            type="submit"
            disabled={!content || (answering === null && !draft.trim())}
            aria-label={answering !== null ? "Stop" : "Send"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-white disabled:opacity-40"
          >
            {answering !== null ? <Square className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          {content?.register?.notice}
          {aiOn && (
            <>
              {" "}
              Answers are written by Google's AI and can be wrong. Google may use what you type to improve
              its products, so leave out names, phone and flat numbers. Protected by reCAPTCHA:{" "}
              <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>,{" "}
              <a className="underline" href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Terms</a>.
            </>
          )}
        </p>
      </form>
      {pictures && <SourcePictures pictures={pictures} onClose={() => setPictures(null)} />}
    </div>
  )
}

function Chip({ children, ...props }: { children: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" {...props} className="h-9 shrink-0 rounded-full border px-3 text-sm hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-950 disabled:opacity-50">
      {children}
    </button>
  )
}

/** Shows bold text, bullets and references. Anything else stays plain text. */
function AnswerText({ text }: { text: string }) {
  const inline = (line: string) =>
    line.split(/(\*\*[^*]+\*\*|\[(?:P63-\d\d|[AED]\d{1,3})\])/).map((part, i) => {
      if (/^\[.+\]$/.test(part) && REF.test(part)) {
        return <span key={i} className="mx-0.5 rounded bg-emerald-50 px-1 text-xs font-semibold text-emerald-800">{part.slice(1, -1)}</span>
      }
      return part.startsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part
    })
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
  return (
    <div className="space-y-2 break-words">
      {lines.map((l, i) => {
        const bullet = l.match(/^[-*•]\s+(.*)/)
        return bullet ? (
          <div key={i} className="flex gap-2 pl-1"><span aria-hidden>•</span><span className="min-w-0">{inline(bullet[1])}</span></div>
        ) : (
          <p key={i}>{inline(l.replace(/^#+\s*/, ""))}</p>
        )
      })}
    </div>
  )
}

function SourceItem({ source, open, onPictures, onLeave }: { source: Source; open: boolean; onPictures: (p: Rule["images"]) => void; onLeave: () => void }) {
  if (source.rule) return <RuleCard rule={source.rule} open={open} onPictures={onPictures} />
  const style = "block rounded-xl border px-4 py-3 hover:border-emerald-700"
  const body = (
    <>
      <span className="block font-medium">{source.title} ({source.ref})</span>
      <span className="block text-sm text-muted-foreground">{source.detail}</span>
    </>
  )
  return source.url.startsWith("/") ? (
    <Link to={source.url} onClick={onLeave} className={style}>{body}</Link>
  ) : (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className={style}>{body}</a>
  )
}

function RuleTopics({ rules, onBack, onPick }: { rules: Rule[]; onBack: () => void; onPick: (r: Rule) => void }) {
  const categories = [...new Set(rules.map((r) => r.category))]
  return (
    <div>
      <button onClick={onBack} className="mb-2 flex h-11 items-center gap-1 font-medium text-emerald-800">
        <ChevronLeft className="h-4 w-4" /> Back to chat
      </button>
      {categories.map((c) => {
        const group = rules.filter((r) => r.category === c)
        return (
          <details key={c} className="border-b">
            <summary className="cursor-pointer py-3 font-medium">{c} <span className="font-normal text-muted-foreground">({group.length})</span></summary>
            {group.map((r) => (
              <button key={r.id} onClick={() => onPick(r)} className="block w-full rounded-lg px-4 py-2.5 text-left hover:bg-emerald-50 hover:text-emerald-950">{r.topic}</button>
            ))}
          </details>
        )
      })}
    </div>
  )
}
