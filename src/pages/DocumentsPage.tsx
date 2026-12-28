import { Link } from "react-router-dom"
import { api } from "@/lib/api"
import { useLoad } from "@/lib/hooks"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DocumentList } from "@/components/DocumentList"
import { LoadError } from "@/components/LoadError"
import { PageHero } from "@/components/PageHero"
import { Lock } from "lucide-react"

export default function DocumentsPage() {
  const { data, error, reload, loading } = useLoad(api.documents.list)
  const documents = data ?? []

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
          <DocumentList documents={documents} />
        )}
        <Card className="mt-10">
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <h2 className="font-medium">Private documents</h2>
                <p className="text-sm text-muted-foreground">
                  SOPs and other internal files. Sign in with a Google account the committee has added.
                </p>
              </div>
            </div>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <Link to="/documents/private">Sign in to view</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
