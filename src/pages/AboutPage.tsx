import { api } from "@/lib/api"
import { useLoad } from "@/lib/hooks"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { LoadError } from "@/components/LoadError"
import { StoredImage } from "@/components/StoredImage"
import { PageHero } from "@/components/PageHero"

export default function AboutPage() {
  const { data, error, reload, loading } = useLoad(api.bearers.list)
  const bearers = data ?? []

  return (
    <div>
      <PageHero
        eyebrow="Who We Are"
        title="About the Association"
        description="The Park63 Flat Owners Welfare Association — run by residents, for the residents of Shriram Park63"
      />
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <p className="max-w-4xl text-lg leading-relaxed text-muted-foreground">
          The Park63 Flat Owners Welfare Association is the registered body
          representing the flat owners and residents of Shriram Park63,
          Perungalathur, Chennai.
        </p>
        <p className="mt-4 max-w-4xl leading-relaxed text-muted-foreground">
          The primary function and objective of the association is to provide
          for the maintenance, repair, and replacement of the common areas and
          facilities of the property, and to promote the welfare, safety, and
          harmony of all residents.
        </p>

        <h2 className="font-display mt-14 text-2xl font-semibold tracking-tight sm:text-3xl">
          Office Bearers
        </h2>
        <p className="mt-4 max-w-4xl leading-relaxed text-muted-foreground">
          The affairs of the association are managed by a team of office bearers
          elected by the general body of flat owners at the Annual General Body
          Meeting. They serve in a voluntary capacity — overseeing maintenance
          of common areas and amenities, managing funds, coordinating with
          vendors and the facility management team, and keeping the community
          informed through this portal.
        </p>

        {error ? (
          <div className="mt-8">
            <LoadError message={error} onRetry={reload} />
          </div>
        ) : loading ? (
          <p className="mt-8 text-sm text-muted-foreground">Loading…</p>
        ) : bearers.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            The list of office bearers will be updated here shortly.
          </p>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {bearers.map((b, i) => (
              <Card
                key={b.id}
                className="card-lift animate-fade-up overflow-hidden rounded-2xl p-0"
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                {b.image_id ? (
                  <div className="img-zoom">
                    <StoredImage
                      id={b.image_id}
                      alt={b.name}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-emerald-800 to-teal-800">
                    <span className="font-display text-6xl font-semibold text-white/80">
                      {b.name.charAt(0)}
                    </span>
                  </div>
                )}
                <CardContent className="pt-1 pb-5">
                  <Badge className="rounded-full bg-emerald-700/10 capitalize text-emerald-800 hover:bg-emerald-700/10">
                    {b.role}
                  </Badge>
                  <h3 className="font-display mt-2 text-xl font-semibold">
                    {b.name}
                  </h3>
                  {b.bio && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                      {b.bio}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <h2 className="font-display mt-14 text-2xl font-semibold tracking-tight sm:text-3xl">
          Location
        </h2>
        <p className="mt-4 max-w-4xl leading-relaxed text-muted-foreground">
          Shriram Park63 is located in Perungalathur, a fast-growing suburb on
          the southern edge of Chennai, well connected by the GST Road,
          Perungalathur railway station, and the Chennai Outer Ring Road.
        </p>
      </div>
    </div>
  )
}
