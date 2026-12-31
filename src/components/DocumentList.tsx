import type { CommunityDocument } from "@/lib/api"
import { formatDate } from "@/lib/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ExternalLink, FileText } from "lucide-react"

/** Links to files in Google Drive, grouped by category. */
export function DocumentList({ documents }: { documents: CommunityDocument[] }) {
  const categories = [...new Set(documents.map((d) => d.category))]
  return (
    <div className="space-y-8">
      {categories.map((cat) => (
        <div key={cat}>
          <h2 className="mb-3">
            <Badge variant="secondary" className="capitalize">
              {cat}
            </Badge>
          </h2>
          <div className="divide-y overflow-hidden rounded-2xl border shadow-sm">
            {documents
              .filter((d) => d.category === cat)
              .map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-emerald-50/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-700/10">
                      <FileText className="h-5 w-5 text-emerald-700" />
                    </div>
                    <div className="min-w-0 break-words">
                      <div className="font-medium">{d.title}</div>
                      {d.description && (
                        <div className="text-sm text-muted-foreground">{d.description}</div>
                      )}
                      <div className="text-xs text-muted-foreground">
                        Added {formatDate(d.created_at)}
                      </div>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="lg" className="shrink-0 rounded-full">
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${d.title}`}
                    >
                      <ExternalLink className="mr-1 h-4 w-4" /> Open
                    </a>
                  </Button>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  )
}
