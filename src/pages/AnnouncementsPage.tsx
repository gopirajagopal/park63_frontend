import { useCallback, useState } from "react"
import { api } from "@/lib/api"
import { useLoad } from "@/lib/hooks"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AnnouncementCard } from "@/components/AnnouncementCard"
import { LoadError } from "@/components/LoadError"
import { PageHero } from "@/components/PageHero"

const PAGE = 12

export default function AnnouncementsPage() {
  const [max, setMax] = useState(PAGE)
  // One extra record shows whether there are older ones left to load.
  const load = useCallback(() => api.announcements.list(max + 1), [max])
  const { data, error, reload, loading } = useLoad(load)
  const items = data?.slice(0, max) ?? []

  return (
    <div>
      <PageHero
        eyebrow="Stay Informed"
        title="Announcements"
        description="Official notices and circulars from the association"
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-10 text-center text-muted-foreground">
              No announcements yet. Check back soon.
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {items.map((a) => (
                <AnnouncementCard key={a.id} announcement={a} />
              ))}
            </div>
            {data!.length > max && (
              <div className="mt-8 text-center">
                <Button variant="outline" size="lg" onClick={() => setMax(max + PAGE)}>
                  Show older announcements
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
