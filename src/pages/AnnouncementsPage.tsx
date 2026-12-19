import { useEffect, useState } from "react"
import { api, type Announcement } from "@/lib/api"
import { Card, CardContent } from "@/components/ui/card"
import { AnnouncementCard } from "@/components/AnnouncementCard"
import { PageHero } from "@/components/PageHero"

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.announcements
      .list()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <PageHero
        eyebrow="Stay Informed"
        title="Announcements"
        description="Official notices and circulars from the association"
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-10 text-center text-muted-foreground">
              No announcements yet. Check back soon.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((a) => (
              <AnnouncementCard key={a.id} announcement={a} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
