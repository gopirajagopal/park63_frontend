import { Link } from "react-router-dom"
import { Mail, MapPin, Phone } from "lucide-react"
import { NAV_LINKS } from "@/components/SiteHeader"

export function SiteFooter() {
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
          <h4 className="mb-3 font-semibold text-white">Quick Links</h4>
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
          <h4 className="mb-3 font-semibold text-white">Contact</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              Shriram Park63, Perungalathur, Chennai, Tamil Nadu, India
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" />
              association@park63.in
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0" />
              +91 90000 00000
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-emerald-300">
        © {new Date().getFullYear()} Park63 Flat Owners Welfare Association. All
        rights reserved.
      </div>
    </footer>
  )
}
