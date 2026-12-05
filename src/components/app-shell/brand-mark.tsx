import Link from "next/link";
import { es } from "@/lib/i18n/es";
import { LogoMark } from "./logo-mark";

/** Símbolo de Darle Otra Vuelta, nombre del producto y submarca. */
export function BrandMark({
  tone = "light",
  href = "/dashboard",
  badge,
}: {
  tone?: "light" | "night";
  href?: string;
  badge?: string;
}) {
  const night = tone === "night";
  return (
    <Link href={href} className="flex flex-col gap-0.5 px-2">
      <span className="flex items-center gap-2.5">
        <LogoMark className="h-9 w-10 shrink-0" />
        <span className={`wordmark ${night ? "text-on-night" : "text-ink"}`}>{es.app.name}</span>
        {badge ? <span className="eyebrow rounded-full bg-lime px-2 py-0.5 text-ink">{badge}</span> : null}
      </span>
      <span className={`pl-12.5 text-caption ${night ? "text-on-night/70" : "text-ink-muted"}`}>{es.nav.brandBy}</span>
    </Link>
  );
}
