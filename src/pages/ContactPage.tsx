import { Card, CardContent } from "@/components/ui/card"
import { PageHero } from "@/components/PageHero"
import { phoneHref, useContact } from "@/lib/contact"
import { Clock, Mail, MapPin, Phone } from "lucide-react"

export default function ContactPage() {
  const { contact, state } = useContact()
  const items = [
    { icon: MapPin, title: "Address", text: contact.address, href: null },
    { icon: Phone, title: "Phone", text: contact.phone, href: phoneHref(contact.phone) },
    { icon: Mail, title: "Email", text: contact.email, href: `mailto:${contact.email}` },
    { icon: Clock, title: "Office Hours", text: contact.office_hours, href: null },
  ].filter((i) => i.text)

  return (
    <div>
      <PageHero
        eyebrow="Get in Touch"
        title="Contact Us"
        description="Reach out to the association office for queries, suggestions, or to report an issue"
      />
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {items.map((f) => (
            <Card key={f.title} className="card-lift rounded-2xl">
              <CardContent className="py-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700/10">
                  <f.icon className="h-6 w-6 text-emerald-700" />
                </div>
                <h2 className="font-display mt-3 text-base font-semibold">{f.title}</h2>
                {f.href ? (
                  <a
                    href={f.href}
                    className="mt-1 inline-block py-1 text-base break-all text-emerald-700 underline underline-offset-4"
                  >
                    {f.text}
                  </a>
                ) : (
                  <p className="mt-1 whitespace-pre-wrap text-base text-muted-foreground">{f.text}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        {state === "ready" && !contact.phone && !contact.email && (
          <p className="mt-6 text-muted-foreground">
            The association's phone number and email will be added here shortly.
          </p>
        )}
        {state === "error" && (
          <p role="alert" className="mt-6 text-muted-foreground">
            The phone number and email could not be loaded. Please refresh the page.
          </p>
        )}
      </div>
    </div>
  )
}
