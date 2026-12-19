import { Card, CardContent } from "@/components/ui/card"
import { PageHero } from "@/components/PageHero"
import { Clock, Mail, MapPin, Phone } from "lucide-react"

const ITEMS = [
  {
    icon: MapPin,
    title: "Address",
    lines: ["Shriram Park63, Perungalathur,", "Chennai, Tamil Nadu, India"],
  },
  { icon: Mail, title: "Email", lines: ["association@park63.in"] },
  { icon: Phone, title: "Phone", lines: ["+91 90000 00000"] },
  { icon: Clock, title: "Office Hours", lines: ["Mon – Sat, 10:00 AM – 6:00 PM"] },
]

export default function ContactPage() {
  return (
    <div>
      <PageHero
        eyebrow="Get in Touch"
        title="Contact Us"
        description="Reach out to the association office for queries, suggestions, or to report an issue"
      />
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {ITEMS.map((f) => (
            <Card key={f.title} className="card-lift rounded-2xl">
              <CardContent className="pt-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700/10">
                  <f.icon className="h-6 w-6 text-emerald-700" />
                </div>
                <h3 className="font-display mt-3 font-semibold">{f.title}</h3>
                {f.lines.map((l) => (
                  <p key={l} className="text-sm text-muted-foreground">
                    {l}
                  </p>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
