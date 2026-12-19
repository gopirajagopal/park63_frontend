import { useEffect, useState } from "react"
import { api, type CommunityDocument } from "@/lib/api"
import { formatDate, formatSize } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PageHero } from "@/components/PageHero"
import { Download, FileText } from "lucide-react"

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<CommunityDocument[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.documents
      .list()
      .then(setDocuments)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const categories = [...new Set(documents.map((d) => d.category))]

  return (
    <div>
      <PageHero
        eyebrow="Resource Centre"
        title="Documents"
        description="Forms, meeting minutes, reports and circulars for residents"
      />
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        {loading ? (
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
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold capitalize">
                <Badge variant="secondary" className="capitalize">
                  {cat}
                </Badge>
              </h2>
              <div className="overflow-hidden rounded-2xl border shadow-sm">
                {documents
                  .filter((d) => d.category === cat)
                  .map((d, i) => (
                    <div
                      key={d.id}
                      className={`flex items-center justify-between gap-4 p-4 transition-colors hover:bg-emerald-50/60 ${
                        i % 2 === 0 ? "bg-muted/40" : "bg-background"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-700/10">
                          <FileText className="h-5 w-5 text-emerald-700" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-medium">{d.title}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {d.description || d.original_filename} ·{" "}
                            {formatSize(d.file_size)} ·{" "}
                            {formatDate(d.created_at)}
                          </div>
                        </div>
                      </div>
                      <a href={api.documents.downloadUrl(d.id)} download>
                        <Button size="sm" variant="outline" className="shrink-0 rounded-full">
                          <Download className="mr-1 h-4 w-4" /> Download
                        </Button>
                      </a>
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
