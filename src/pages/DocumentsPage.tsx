import { api } from "@/lib/api"
import { formatDate } from "@/lib/format"
import { useLoad } from "@/lib/hooks"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { LoadError } from "@/components/LoadError"
import { PageHero } from "@/components/PageHero"
import { ExternalLink, FileText } from "lucide-react"

export default function DocumentsPage() {
  const { data, error, reload, loading } = useLoad(api.documents.list)
  const documents = data ?? []
  const categories = [...new Set(documents.map((d) => d.category))]

  return (
    <div>
      <PageHero
        eyebrow="Resource Centre"
        title="Documents"
        description="Forms, meeting minutes, reports and circulars for residents"
      />
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : documents.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              No documents published yet.
            </CardContent>
          </Card>
        ) : (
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
        )}
      </div>
    </div>
  )
}
