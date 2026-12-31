import { useState } from "react"
import type { Rule } from "@/lib/assistant"
import { StoredImage } from "@/components/StoredImage"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const STATUS: Record<string, string> = {
  "Latest found": "Newest version found, not yet confirmed by FOWA",
  "Check with FOWA": "Unclear: check with FOWA",
  Superseded: "Replaced by a later notice",
  "Event only": "Applied to one event only",
}

export function RuleCard({ rule, open, onPictures }: { rule: Rule; open: boolean; onPictures: (p: Rule["images"]) => void }) {
  const rows = [
    ["Rule", rule.rule],
    ["Applies to", rule.applies],
    ["Penalty", rule.penalty],
    ["Note", rule.notes],
    ["Source", rule.source],
  ].filter(([, value]) => value)
  const unsure = rule.status !== "Latest found" && rule.status !== "Approved"
  return (
    <details open={open} className="rounded-xl border">
      <summary className="cursor-pointer px-4 py-3 font-medium">
        {rule.topic} ({rule.id})
        <span className={`block text-sm font-normal ${unsure ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground"}`}>
          {rule.date}. {STATUS[rule.status] ?? rule.status}
        </span>
      </summary>
      <div className="space-y-3 px-4 pb-4 text-sm">
        <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-2">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
        {rule.table && (
          <table className="w-full text-left text-[13px]">
            <tbody>
              {rule.table.map((row, i) => (
                <tr key={i} className={`border-b align-top ${i ? "" : "font-semibold"}`}>
                  {row.map((cell, n) => <td key={n} className="py-1.5 pr-2">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {rule.images.length > 0 && (
          <Button className="h-11 bg-emerald-800 text-white hover:bg-emerald-900" onClick={() => onPictures(rule.images)}>
            See the source{rule.images.length > 1 ? ` (${rule.images.length} images)` : ""}
          </Button>
        )}
        {rule.link.startsWith("https://") && (
          <a href={rule.link} target="_blank" rel="noopener noreferrer" className="block font-medium text-emerald-800 underline">Open the linked page</a>
        )}
      </div>
    </details>
  )
}

export function SourcePictures({ pictures, onClose }: { pictures: Rule["images"]; onClose: () => void }) {
  const [at, setAt] = useState(0)
  const picture = pictures[at]
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[94dvh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="pr-8">{picture.label}</DialogTitle>
          <DialogDescription>Picture {at + 1} of {pictures.length}</DialogDescription>
        </DialogHeader>
        <div key={picture.id} className="min-h-0 flex-1 overflow-y-auto">
          <StoredImage id={picture.id} alt={picture.label} className="min-h-60 w-full" />
        </div>
        {pictures.length > 1 && (
          <div className="flex justify-between">
            <Button variant="outline" size="lg" disabled={at === 0} onClick={() => setAt(at - 1)}>Previous</Button>
            <Button variant="outline" size="lg" disabled={at === pictures.length - 1} onClick={() => setAt(at + 1)}>Next</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
