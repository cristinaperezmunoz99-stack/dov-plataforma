import Link from "next/link";
import { BrandMark } from "@/components/app-shell/brand-mark";
import { LogoMark } from "@/components/app-shell/logo-mark";
import { AuthAssistants, AuthDemo, AuthFacts } from "@/components/auth/auth-showcase";
import { es } from "@/lib/i18n/es";

const t = es.authShell;

/**
 * Acceso y registro. En escritorio: a la izquierda qué hay dentro (ejemplo en directo y asistentes),
 * a la derecha el formulario. En el móvil: presentación, formulario y después el escaparate.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:grid-rows-[auto_1fr]">
      <section className="bg-paper flex flex-col gap-6 px-6 pt-8 pb-6 lg:col-start-1 lg:row-start-1 lg:px-14 lg:pt-10 lg:pb-8">
        <BrandMark href="/login" />
        <div className="auth-enter flex max-w-2xl flex-col gap-5">
          <span className="eyebrow inline-flex items-center gap-2.5 self-start rounded-full bg-night px-4 py-2 text-on-night">
            <span aria-hidden="true" className="demo-live size-2 rounded-full bg-lime" />
            {t.eyebrow}
          </span>
          <h1 className="font-serif text-display text-ink sm:text-mega">
            {t.title} <em className="text-primary">{t.titleAccent}</em>
          </h1>
          <p className="hidden max-w-xl text-body text-ink-muted sm:block">{t.lead}</p>
        </div>
      </section>

      <main className="relative isolate flex flex-col items-center justify-center gap-6 overflow-hidden bg-primary px-4 py-12 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:px-10">
        <LogoMark className="auth-orbit pointer-events-none absolute -right-40 -bottom-32 -z-10 h-[34rem] w-[37rem] opacity-25 mix-blend-screen" />
        <div className="auth-enter w-full max-w-md rounded-lg bg-surface p-8 shadow-lg [animation-delay:120ms]">
          {children}
        </div>
        <nav className="flex gap-4 text-body-sm">
          <Link href="/legal/terminos" className="text-on-primary/85 hover:text-on-primary">
            {es.legal.footer.terms}
          </Link>
          <Link href="/legal/privacidad" className="text-on-primary/85 hover:text-on-primary">
            {es.legal.footer.privacy}
          </Link>
          <Link href="/legal/proveedores" className="text-on-primary/85 hover:text-on-primary">
            {es.legal.footer.providers}
          </Link>
        </nav>
      </main>

      <section className="bg-paper flex flex-col gap-8 px-6 pt-4 pb-12 lg:col-start-1 lg:row-start-2 lg:px-14 lg:pb-10">
        <AuthDemo />
        <AuthAssistants />
        <AuthFacts />
      </section>
    </div>
  );
}
