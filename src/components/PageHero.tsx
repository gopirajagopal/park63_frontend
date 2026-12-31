import { usePageTitle } from "@/lib/hooks"

export function PageHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description?: string
}) {
  usePageTitle(title)
  return (
    <section className="hero-mesh relative overflow-hidden text-white">
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(circle, white 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="animate-fade-up text-[11px] font-semibold uppercase tracking-[0.25em] text-emerald-300">
          {eyebrow}
        </p>
        <h1
          className="font-display mt-2 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl"
          style={{ animationDelay: "0.08s" }}
        >
          <span className="animate-fade-up block">{title}</span>
        </h1>
        {description && (
          <p
            className="animate-fade-up mt-2 max-w-2xl text-sm text-emerald-100/90"
            style={{ animationDelay: "0.16s" }}
          >
            {description}
          </p>
        )}
      </div>
    </section>
  )
}
