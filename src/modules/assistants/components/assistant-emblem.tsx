/**
 * Ilustración de cada asistente para su tarjeta. Dibujos propios, solo con los colores de la marca.
 * Un asistente nuevo sin dibujo propio usa el genérico: no hace falta tocar código para añadirlo.
 */

type Emblem = { panel: string; art: React.ReactNode };

const line = "stroke-ink";
const S = { strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const EMBLEMS: Record<string, Emblem> = {
  "la-brujula": {
    panel: "bg-lavender",
    art: (
      <>
        <circle cx="60" cy="60" r="38" className={`fill-surface ${line}`} {...S} />
        <circle cx="60" cy="60" r="30" className="fill-none stroke-lavender" strokeWidth={2} strokeDasharray="2 6" />
        <path d="M60 24 L70 60 L60 60 Z" className={`fill-primary ${line}`} {...S} />
        <path d="M60 24 L50 60 L60 60 Z" className={`fill-lavender-soft ${line}`} {...S} />
        <path d="M60 96 L50 60 L60 60 Z" className={`fill-lime ${line}`} {...S} />
        <path d="M60 96 L70 60 L60 60 Z" className={`fill-surface ${line}`} {...S} />
        <circle cx="60" cy="60" r="4" className={`fill-ink ${line}`} {...S} />
      </>
    ),
  },
  "el-espejo": {
    panel: "bg-lime",
    art: (
      <>
        <ellipse cx="60" cy="50" rx="28" ry="36" className={`fill-surface ${line}`} {...S} />
        <ellipse cx="60" cy="50" rx="20" ry="27" className="fill-lavender-soft" />
        <path d="M48 40 L58 30 M48 52 L66 34" className={`fill-none ${line}`} {...S} />
        <path d="M60 86 L60 104 M48 104 L72 104" className={`fill-none ${line}`} {...S} />
        <path d="M94 22 L94 32 M89 27 L99 27" className="fill-none stroke-primary" {...S} />
      </>
    ),
  },
  "el-taller": {
    panel: "bg-primary",
    art: (
      <>
        <path d="M30 20 H74 L88 34 V100 H30 Z" className={`fill-surface ${line}`} {...S} />
        <path d="M74 20 V34 H88" className={`fill-lavender-soft ${line}`} {...S} />
        <rect x="38" y="46" width="10" height="10" rx="2" className={`fill-lime ${line}`} {...S} />
        <path d="M40 51 L43 54 L47 48" className={`fill-none ${line}`} strokeWidth={2.5} strokeLinecap="round" />
        <path d="M56 51 H78" className={`fill-none ${line}`} {...S} />
        <rect x="38" y="64" width="10" height="10" rx="2" className={`fill-surface ${line}`} {...S} />
        <path d="M56 69 H74" className={`fill-none ${line}`} {...S} />
        <rect x="38" y="82" width="10" height="10" rx="2" className={`fill-surface ${line}`} {...S} />
        <path d="M56 87 H70" className={`fill-none ${line}`} {...S} />
        <path d="M84 96 L102 62 L108 66 L90 100 L83 103 Z" className={`fill-lime ${line}`} {...S} />
      </>
    ),
  },
  "el-puente": {
    panel: "bg-lavender-soft",
    art: (
      <>
        <path d="M14 58 H106" className={`fill-none ${line}`} {...S} />
        <path d="M22 58 Q60 14 98 58" className={`fill-none stroke-primary`} strokeWidth={4} strokeLinecap="round" />
        <path d="M34 58 V44 M47 58 V34 M60 58 V30 M73 58 V34 M86 58 V44" className={`fill-none ${line}`} {...S} />
        <path d="M22 58 V80 M98 58 V80" className={`fill-none ${line}`} {...S} />
        <path d="M10 84 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" className="fill-none stroke-lavender" {...S} />
        <path d="M18 96 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0" className="fill-none stroke-lavender" {...S} />
        <circle cx="92" cy="22" r="7" className={`fill-lime ${line}`} {...S} />
      </>
    ),
  },
  "el-redactor": {
    panel: "bg-surface-sunken",
    art: (
      <>
        <rect x="26" y="18" width="52" height="80" rx="4" className={`fill-surface ${line}`} {...S} />
        <path d="M36 34 H68 M36 46 H68 M36 58 H62 M36 70 H66" className={`fill-none ${line}`} {...S} />
        <path d="M36 84 q6 -6 10 0 t10 0" className="fill-none stroke-primary" {...S} />
        <path d="M74 98 L96 54 L106 59 L84 103 L72 108 Z" className={`fill-primary ${line}`} {...S} />
        <path d="M96 54 L100 46 L110 51 L106 59" className={`fill-lavender ${line}`} {...S} />
      </>
    ),
  },
  "el-narrador": {
    panel: "bg-lime",
    art: (
      <>
        <path d="M60 44 Q40 34 16 38 V92 Q40 88 60 98 Z" className={`fill-surface ${line}`} {...S} />
        <path d="M60 44 Q80 34 104 38 V92 Q80 88 60 98 Z" className={`fill-lavender-soft ${line}`} {...S} />
        <path
          d="M26 52 Q38 50 50 55 M26 64 Q38 62 50 67 M70 55 Q82 50 94 52 M70 67 Q82 62 94 64"
          className={`fill-none ${line}`}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d="M60 12 L64 22 L74 23 L66 29 L69 39 L60 33 L51 39 L54 29 L46 23 L56 22 Z"
          className={`fill-primary ${line}`}
          {...S}
        />
      </>
    ),
  },
  "el-simulador": {
    panel: "bg-lavender",
    art: (
      <>
        <path
          d="M14 26 H66 Q72 26 72 32 V58 Q72 64 66 64 H34 L22 76 V64 H14 Q8 64 8 58 V32 Q8 26 14 26 Z"
          className={`fill-surface ${line}`}
          {...S}
        />
        <circle cx="28" cy="45" r="3.5" className="fill-ink" />
        <circle cx="40" cy="45" r="3.5" className="fill-ink" />
        <circle cx="52" cy="45" r="3.5" className="fill-ink" />
        <path
          d="M54 56 H106 Q112 56 112 62 V88 Q112 94 106 94 H98 V106 L86 94 H54 Q48 94 48 88 V62 Q48 56 54 56 Z"
          className={`fill-lime ${line}`}
          {...S}
        />
        <path d="M62 70 H98 M62 80 H86" className={`fill-none ${line}`} {...S} />
      </>
    ),
  },
  "el-umbral": {
    panel: "bg-night",
    art: (
      <>
        <path d="M60 96 L96 108 H24 Z" className="fill-lime" opacity={0.85} />
        <rect x="38" y="20" width="44" height="76" rx="2" className="fill-lime stroke-on-night" {...S} />
        <path d="M38 20 L22 28 V104 L38 96 Z" className="fill-primary stroke-on-night" {...S} />
        <circle cx="31" cy="64" r="2.5" className="fill-on-night" />
        <path d="M14 104 H106" className="fill-none stroke-on-night" {...S} />
        <path d="M98 22 L98 30 M94 26 L102 26" className="fill-none stroke-lavender" {...S} />
      </>
    ),
  },
};

const GENERIC: Emblem = {
  panel: "bg-surface-sunken",
  art: (
    <>
      <circle cx="60" cy="60" r="34" className={`fill-surface ${line}`} {...S} />
      <circle cx="60" cy="60" r="12" className={`fill-lavender ${line}`} {...S} />
    </>
  ),
};

/** `card`: cabecera de la tarjeta del asistente. `chip`: miniatura cuadrada (pantalla de acceso). */
export function AssistantEmblem({ slug, size = "card" }: { slug: string; size?: "card" | "chip" }) {
  const emblem = EMBLEMS[slug] ?? GENERIC;
  const chip = size === "chip";
  return (
    <div
      className={`flex items-center justify-center ${emblem.panel} ${chip ? "size-14 shrink-0 rounded-md" : "h-36 rounded-t-lg"}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className={chip ? "size-12" : "h-28 w-28"}>
        {emblem.art}
      </svg>
    </div>
  );
}
