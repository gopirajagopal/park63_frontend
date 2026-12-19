import { useState } from "react"
import { Link, NavLink } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Menu, X } from "lucide-react"

export const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Announcements", to: "/announcements" },
  { label: "Events", to: "/events" },
  { label: "Documents", to: "/documents" },
  { label: "Contact", to: "/contact" },
]

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-foreground ${
      isActive
        ? "bg-emerald-50 text-emerald-800"
        : "text-muted-foreground hover:bg-accent"
    }`

  return (
    <header className="sticky top-0 z-50 border-b bg-white/85 shadow-sm backdrop-blur-md dark:bg-background/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo.png" alt="Park63 logo" className="h-12 w-auto" />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight">
              Shriram Park63
            </div>
            <div className="text-[11px] text-muted-foreground">
              Perungalathur, Chennai
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === "/"} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          <Link to="/admin/login">
            <Button size="sm" variant="outline" className="ml-2">
              Admin Login
            </Button>
          </Link>
        </nav>

        <button
          className="md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="border-t px-4 py-3 md:hidden">
          {NAV_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent ${
                  isActive ? "bg-emerald-50 text-emerald-800" : "text-muted-foreground"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          <Link to="/admin/login" onClick={() => setMobileOpen(false)}>
            <Button size="sm" variant="outline" className="mt-2 w-full">
              Admin Login
            </Button>
          </Link>
        </nav>
      )}
    </header>
  )
}
