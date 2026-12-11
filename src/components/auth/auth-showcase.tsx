import { es } from "@/lib/i18n/es";
import { AssistantEmblem } from "@/modules/assistants/components/assistant-emblem";

const t = es.authShell;
const d = t.demo;

function Typing({ step }: { step: string }) {
  return (
    <span className={`demo-step ${step} absolute left-0 top-0 flex gap-1 rounded-lg bg-on-night/10 px-4 py-3`}>
      <span className="demo-dot size-1.5 rounded-full bg-on-night/70" />
      <span className="demo-dot size-1.5 rounded-full bg-on-night/70 [animation-delay:150ms]" />
      <span className="demo-dot size-1.5 rounded-full bg-on-night/70 [animation-delay:300ms]" />
    </span>
  );
}

/** Conversación de ejemplo que se reproduce sola: el caso, la formulación y la ficha en PDF. */
export function AuthDemo() {
  return (
    <figure
      aria-label={d.label}
      className="bg-night-dots relative w-full max-w-xl overflow-hidden rounded-lg p-5 text-on-night shadow-lg"
    >
      <figcaption className="mb-4 flex items-center justify-between gap-3 border-b border-on-night/15 pb-3">
        <span className="flex items-center gap-2">
          <span className="eyebrow rounded-full bg-lime px-2.5 py-1 text-ink">{d.caseCode}</span>
          <span className="flex items-center gap-1.5 text-caption text-on-night/75">
            <span className="demo-live size-2 rounded-full bg-lime" />
            {d.live}
          </span>
        </span>
        <span className="text-caption text-on-night/60">{d.time}</span>
      </figcaption>

      <div className="flex flex-col gap-3 text-body-sm">
        <p className="demo-step demo-s1 ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-lavender-soft px-4 py-3 text-ink">
          {d.user}
        </p>

        <div className="relative">
          <Typing step="demo-t1" />
          <div className="demo-step demo-s2 max-w-[92%] rounded-lg rounded-tl-sm bg-on-night/10 px-4 py-3">
            <p className="eyebrow mb-1 text-lavender">{d.brujula}</p>
            <p className="text-on-night/90">{d.brujulaText}</p>
          </div>
        </div>

        <p className="demo-step demo-s3 flex items-center gap-2 self-start rounded-full bg-lime/15 px-3 py-1 text-caption text-lime">
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {d.saved}
        </p>

        <div className="relative">
          <Typing step="demo-t2" />
          <div className="demo-step demo-s4 flex max-w-[92%] items-end gap-3 rounded-lg rounded-tl-sm bg-on-night/10 p-3">
            <div className="w-44 shrink-0 rotate-[-2deg] rounded-sm bg-surface p-3 text-ink shadow-md">
              <p className="mb-2 border-b-2 border-primary pb-1 font-serif text-heading leading-tight text-primary-hover">
                {d.sheetTitle}
              </p>
              {d.sheetLines.map((line) => (
                <p key={line} className="mb-1.5 border-b border-border pb-1 text-[10px] leading-tight text-ink-muted">
                  {line}
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-2 pb-1">
              <p className="eyebrow text-lavender">{d.taller}</p>
              <span className="demo-step demo-s5 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-caption font-semibold text-on-primary">
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                  <path
                    d="M8 2v8m0 0 3.5-3.5M8 10 4.5 6.5M3 13h10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {d.download}
              </span>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}

/** Los asistentes publicados, en una cinta que avanza sola (se detiene al pasar el ratón). */
export function AuthAssistants() {
  const items = t.assistants;
  return (
    <section aria-labelledby="auth-assistants" className="flex w-full flex-col gap-3">
      <h2 id="auth-assistants" className="eyebrow text-ink-muted">
        {t.assistantsTitle}
      </h2>
      <div className="auth-marquee relative overflow-hidden">
        <ul className="auth-marquee-track flex w-max gap-3">
          {[...items, ...items].map((a, i) => (
            <li
              key={`${a.slug}-${i}`}
              aria-hidden={i >= items.length ? true : undefined}
              className="flex w-64 items-center gap-3 rounded-lg border border-border bg-surface p-2.5 pr-4 shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
            >
              <AssistantEmblem slug={a.slug} size="chip" />
              <span className="min-w-0">
                <span className="block text-label font-semibold text-ink">{a.name}</span>
                <span className="block text-caption text-ink-muted">{a.tagline}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function AuthFacts() {
  return (
    <ul className="flex flex-wrap gap-2">
      {t.facts.map((f) => (
        <li key={f} className="rounded-full border border-border-strong px-3 py-1 text-caption font-semibold text-ink">
          {f}
        </li>
      ))}
    </ul>
  );
}
