import { api, type CommunityEvent } from "@/lib/api"
import { Card, CardContent } from "@/components/ui/card"
import { MapPin } from "lucide-react"

export function EventCard({ event }: { event: CommunityEvent }) {
  const d = new Date(event.event_date)
  return (
    <Card className="card-lift overflow-hidden rounded-2xl p-0">
      {event.image_filename && (
        <div className="img-zoom">
          <img
            src={api.images.url(event.image_filename)!}
            alt={event.title}
            className="h-40 w-full object-cover"
          />
        </div>
      )}
      <CardContent className="flex gap-4 pt-6">
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-emerald-700 to-teal-700 text-white shadow-md shadow-emerald-900/20">
          <span className="font-display text-xl font-semibold leading-none">
            {d.getDate()}
          </span>
          <span className="text-[11px] uppercase tracking-wide">
            {d.toLocaleString("en-IN", { month: "short" })}
          </span>
        </div>
        <div className="min-w-0">
          <h3 className="font-display font-semibold leading-snug">{event.title}</h3>
          {event.location && (
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" /> {event.location}
            </p>
          )}
          {event.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {event.description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
