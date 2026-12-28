import { Link } from "react-router-dom"
import { Mail, MapPin, Phone } from "lucide-react"
import { phoneHref, useContact } from "@/lib/contact"
import { NAV_LINKS } from "@/components/SiteHeader"

export function SiteFooter() {
  const { contact } = useContact()
  return (
    <footer className="bg-emerald-950 text-emerald-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Park63 logo"
              className="h-10 w-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
            />
            <span className="text-lg font-bold text-white">Shriram Park63</span>
          </div>
          <p className="mt-4 text-sm text-emerald-200">
            The official portal of the Park63 Flat Owners Welfare Association,
            Perungalathur, Chennai.
          </p>
        </div>
        <div>
          <h2 className="mb-3 font-semibold text-white">Quick Links</h2>
          <ul className="space-y-2 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 font-semibold text-white">Contact</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              {contact.address}
            </li>
            {contact.email && (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <a href={`mailto:${contact.email}`} className="break-all hover:text-white">
                  {contact.email}
                </a>
              </li>
            )}
            {contact.phone && (
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                <a href={phoneHref(contact.phone)} className="hover:text-white">
                  {contact.phone}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-emerald-300">
        © {new Date().getFullYear()} Park63 Flat Owners Welfare Association. All
        rights reserved.{" "}
        <Link to="/admin" className="ml-2 inline-block underline underline-offset-2 hover:text-white">
          Committee sign-in
        </Link>
      </div>
    </footer>
  )
}
