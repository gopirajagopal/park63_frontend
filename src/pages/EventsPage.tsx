import { useEffect, useState } from "react"
import { api, type CommunityEvent } from "@/lib/api"
import { Card, CardContent } from "@/components/ui/card"
import { EventCard } from "@/components/EventCard"
import { PageHero } from "@/components/PageHero"

export default function EventsPage() {
  const [events, setEvents] = useState<CommunityEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.events
      .list()
      .then(setEvents)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const today = new Date(new Date().toDateString())
  const upcoming = events.filter((e) => new Date(e.event_date) >= today)
  const past = events
    .filter((e) => new Date(e.event_date) < today)
    .sort((a, b) => b.event_date.localeCompare(a.event_date))

  return (
    <div>
      <PageHero
        eyebrow="Community Life"
        title="Events"
        description="Community gatherings, meetings and celebrations at Park63"
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No events scheduled yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-10">
          <div>
            <h2 className="font-display mb-4 text-xl font-semibold text-emerald-800">
              Upcoming
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No upcoming events.
              </p>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            )}
          </div>
          {past.length > 0 && (
            <div>
              <h2 className="font-display mb-4 text-xl font-semibold text-muted-foreground">
                Past Events
              </h2>
              <div className="grid gap-5 opacity-70 md:grid-cols-2 lg:grid-cols-3">
                {past.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  )
}
