import { useCallback, useState } from "react"
import { api } from "@/lib/api"
import { useLoad } from "@/lib/hooks"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EventCard } from "@/components/EventCard"
import { LoadError } from "@/components/LoadError"
import { PageHero } from "@/components/PageHero"

const PAGE = 30

export default function EventsPage() {
  const [maxPast, setMaxPast] = useState(PAGE)
  const load = useCallback(async () => {
    const [upcoming, past] = await Promise.all([
      api.events.upcoming(),
      // One extra record shows whether there are older ones left to load.
      api.events.past(maxPast + 1),
    ])
    return { upcoming, past }
  }, [maxPast])
  const { data, error, reload } = useLoad(load)

  return (
    <div>
      <PageHero
        eyebrow="Community Life"
        title="Events"
        description="Community gatherings, meetings and celebrations at Park63"
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : !data ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : data.upcoming.length + data.past.length === 0 ? (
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
              {data.upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No upcoming events.</p>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {data.upcoming.map((e) => (
                    <EventCard key={e.id} event={e} />
                  ))}
                </div>
              )}
            </div>
            {data.past.length > 0 && (
              <div>
                <h2 className="font-display mb-4 text-xl font-semibold text-muted-foreground">
                  Past events
                </h2>
                <div className="grid gap-5 opacity-80 md:grid-cols-2 lg:grid-cols-3">
                  {data.past.slice(0, maxPast).map((e) => (
                    <EventCard key={e.id} event={e} />
                  ))}
                </div>
                {data.past.length > maxPast && (
                  <div className="mt-8 text-center">
                    <Button variant="outline" size="lg" onClick={() => setMaxPast(maxPast + PAGE)}>
                      Show older events
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
