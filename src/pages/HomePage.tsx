import { Link } from "react-router-dom"
import { api } from "@/lib/api"
import { dayAndMonth } from "@/lib/format"
import { useLoad, usePageTitle } from "@/lib/hooks"
import { LoadError } from "@/components/LoadError"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AnnouncementCard } from "@/components/AnnouncementCard"
import { EventCard } from "@/components/EventCard"
import { Building2, CalendarDays, FileText, Megaphone, ArrowRight, Sparkles } from "lucide-react"

const loadNotices = () => api.announcements.list(6)
const loadUpcoming = () => api.events.upcoming(3)

export default function HomePage() {
  usePageTitle("")
  const notices = useLoad(loadNotices)
  const events = useLoad(loadUpcoming)
  const announcements = notices.data ?? []
  const upcoming = events.data ?? []
  const topNotice = announcements[0]
  const nextEvent = upcoming[0]

  const tickerItems = announcements.slice(0, 6)

  return (
    <div>
      {/* Hero */}
      <section className="hero-mesh relative overflow-hidden text-white">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-teal-300/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-emerald-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Shriram Park63 · Perungalathur, Chennai
            </div>
            <h1
              className="font-display animate-fade-up mt-6 text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl"
              style={{ animationDelay: "0.1s" }}
            >
              Park63 Flat Owners{" "}
              <span className="bg-gradient-to-r from-amber-200 to-emerald-200 bg-clip-text text-transparent">
                Welfare Association
              </span>
            </h1>
            <p
              className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-emerald-100/90"
              style={{ animationDelay: "0.2s" }}
            >
              Enhancing quality of life for every resident — maintenance, community events, and
              transparent governance for our homes.
            </p>
            <div
              className="animate-fade-up mt-9 flex flex-wrap gap-3"
              style={{ animationDelay: "0.3s" }}
            >
              <Button
                asChild
                size="lg"
                className="bg-white text-emerald-950 shadow-lg shadow-emerald-950/30 hover:bg-emerald-50"
              >
                <Link to="/announcements">
                  <Megaphone className="mr-2 h-4 w-4" />
                  View Announcements
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-white/5 text-white backdrop-blur hover:bg-white/15 hover:text-white"
              >
                <Link to="/about">
                  About the Association
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* At a glance */}
          {(topNotice || nextEvent) && (
            <div
              className="animate-fade-up space-y-3 rounded-3xl border border-white/20 bg-white/10 p-4 shadow-2xl"
              style={{ animationDelay: "0.35s" }}
            >
              {topNotice && (
                <Link
                  to={`/announcements/${topNotice.id}`}
                  className="block rounded-2xl bg-emerald-950/50 p-5 transition-colors hover:bg-emerald-950/70"
                >
                  <p className="text-sm text-amber-300">
                    {topNotice.is_pinned ? "Important notice" : "Latest notice"}
                  </p>
                  <p className="font-display mt-1 line-clamp-3 break-words text-xl leading-snug">
                    {topNotice.title}
                  </p>
                </Link>
              )}
              {nextEvent && (
                <Link
                  to="/events"
                  className="flex items-center gap-4 rounded-2xl bg-emerald-950/50 p-5 transition-colors hover:bg-emerald-950/70"
                >
                  <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-emerald-950">
                    <span className="font-display text-xl font-semibold leading-none">
                      {dayAndMonth(nextEvent.event_date).day}
                    </span>
                    <span className="text-xs">{dayAndMonth(nextEvent.event_date).month}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm text-amber-300">Next event</span>
                    <span className="font-display line-clamp-2 break-words text-xl leading-snug">
                      {nextEvent.title}
                    </span>
                  </span>
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Announcement ticker */}
        {tickerItems.length > 0 && (
          <div className="relative border-t border-white/15 bg-emerald-950/50 backdrop-blur">
            <div className="flex items-stretch">
              <div className="z-10 flex shrink-0 items-center gap-2 bg-amber-400 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-emerald-950">
                <Megaphone className="h-3.5 w-3.5" /> Latest
              </div>
              <div className="relative flex-1 overflow-hidden">
                <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap px-6 py-2.5 text-sm text-emerald-50">
                  {[...tickerItems, ...tickerItems].map((a, i) => (
                    <Link
                      key={i}
                      // The second copy only fills the loop, so keep it out of tab order.
                      tabIndex={i < tickerItems.length ? undefined : -1}
                      aria-hidden={i < tickerItems.length ? undefined : true}
                      to={`/announcements/${a.id}`}
                      className="transition-colors hover:text-amber-200"
                    >
                      {a.title}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <p className="eyebrow">The Portal</p>
        <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Everything residents need, in one place
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Megaphone,
              title: "Announcements",
              desc: "Official notices & circulars from the association.",
              to: "/announcements",
            },
            {
              icon: CalendarDays,
              title: "Events",
              desc: "Community gatherings, meetings & celebrations.",
              to: "/events",
            },
            {
              icon: FileText,
              title: "Documents",
              desc: "Forms, meeting minutes & reports to read.",
              to: "/documents",
            },
            {
              icon: Building2,
              title: "Community",
              desc: "Run by residents, for the residents of Park63.",
              to: "/about",
            },
          ].map((f, i) => (
            <Link key={f.title} to={f.to} className="group">
              <Card
                className="card-lift animate-fade-up h-full rounded-2xl border-emerald-900/10"
                style={{ animationDelay: `${0.1 + i * 0.08}s` }}
              >
                <CardContent className="pt-7">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-700/10 text-emerald-700 transition-colors group-hover:bg-emerald-700 group-hover:text-white">
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display mt-4 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                  <span className="mt-3 inline-flex items-center text-sm font-medium text-emerald-700 opacity-0 transition-opacity group-hover:opacity-100">
                    Explore <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest announcements */}
      <section className="bg-emerald-50/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Stay Informed</p>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Latest announcements
              </h2>
            </div>
            <Button
              asChild
              variant="outline"
              className="rounded-full border-emerald-700/30 text-emerald-800 hover:bg-emerald-700 hover:text-white"
            >
              <Link to="/announcements">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
          {notices.error ? (
            <LoadError message={notices.error} onRetry={notices.reload} />
          ) : notices.loading ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : announcements.length === 0 ? (
            <Card className="rounded-2xl">
              <CardContent className="py-12 text-center text-muted-foreground">
                No announcements yet. Check back soon.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {announcements.slice(0, 3).map((a) => (
                <AnnouncementCard key={a.id} announcement={a} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Upcoming events */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Mark Your Calendar</p>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Upcoming events
            </h2>
          </div>
          <Button
            asChild
            variant="outline"
            className="rounded-full border-emerald-700/30 text-emerald-800 hover:bg-emerald-700 hover:text-white"
          >
            <Link to="/events">
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
        {events.error ? (
          <LoadError message={events.error} onRetry={events.reload} />
        ) : events.loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : upcoming.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-12 text-center text-muted-foreground">
              No upcoming events scheduled.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        )}
      </section>

      {/* CTA band */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="hero-mesh relative overflow-hidden rounded-3xl px-8 py-14 text-white sm:px-14">
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Have a suggestion or concern?
              </h2>
              <p className="mt-3 max-w-lg text-emerald-100/90">
                The association office is here to help. Reach out with queries, ideas, or to report
                an issue in the community.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="bg-amber-400 font-semibold text-emerald-950 hover:bg-amber-300"
            >
              <Link to="/contact">
                Contact Us <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
