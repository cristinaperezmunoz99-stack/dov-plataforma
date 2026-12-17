/**
 * Convierte un recurso de El Taller (texto en un bloque ```) en una ficha A4 maquetada.
 *
 * El asistente escribe texto normal con unas pocas convenciones (título en la primera línea,
 * "Para qué sirve:", "Cómo se usa:", listas, tablas, huecos con ____, casillas [ ], pausas "...").
 * Aquí se reconocen y se les da forma. Todo el texto se escapa: la ficha no lleva HTML del asistente.
 */

export type Sheet = { title: string; html: string };

const META_LABELS = /^(duración|cuándo usarl[ao]|cuándo|frecuencia|material(es)?|para quién|edad|tiempo)\s*:/i;
const PURPOSE_LABEL = /^(para qué sirve|objetivo)\s*:\s*/i;
const SIGNATURE = /^\[?nombre[^\]]*\]?\s*[·|,-]\s*\[?fecha\]?\s*$/i;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

/** Texto de una línea: negrita, huecos para escribir, casillas y marcadores [para rellenar]. */
/** "0 1 2 3 (4) 5 ... 10": escala para rodear, dibujada como círculos (el marcado entre paréntesis, relleno). */
function scale(raw: string) {
  const parts = raw.trim().split(/\s+/);
  if (parts.length < 5 || !parts.every((p) => /^\(?\d{1,2}\)?$/.test(p))) return null;
  return `<span class="scale">${parts
    .map((p) => (p.startsWith("(") ? `<i class="on">${p.replace(/[()]/g, "")}</i>` : `<i>${p}</i>`))
    .join("")}</span>`;
}

function inline(raw: string) {
  const sc = scale(raw);
  if (sc) return sc;
  let s = escapeHtml(raw);
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|\s)\*(?!\s)(.+?)\*(?=\s|$|[.,;:])/g, "$1<em>$2</em>");
  s = s.replace(/\[ ?\]/g, '<span class="box" aria-hidden="true"></span>');
  s = s.replace(/\[x\]/gi, '<span class="box on" aria-hidden="true"></span>');
  s = s.replace(
    /_{3,}/g,
    (m) => `<span class="blank" style="width:${Math.min(Math.max(m.length * 3, 30), 150)}mm"></span>`,
  );
  s = s.replace(/\[([^\]]{2,40})\]/g, '<span class="fill">$1</span>');
  s = s.replace(/\((\d{1,2})\)/g, '<span class="circled">$1</span>');
  return s;
}

/** Primera letra en mayúscula si el título viene todo en mayúsculas. */
function titleCase(t: string) {
  const letters = t.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "");
  if (letters && letters === letters.toUpperCase()) {
    const lower = t.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return t;
}

function isTableLine(l: string) {
  return /^\s*\|.*\|\s*$/.test(l);
}

function splitRow(l: string) {
  return l
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
}

/** Celda tipo "sí / no" o "yo / otra persona": opciones con casilla para marcar. */
function cell(raw: string) {
  const opts = raw.split(/\s+\/\s+/);
  if (opts.length >= 2 && opts.length <= 4 && opts.every((o) => o.length > 0 && o.length <= 20 && !/\d/.test(o))) {
    return `<span class="opts">${opts.map((o) => `<span><span class="box" aria-hidden="true"></span>${escapeHtml(o)}</span>`).join("")}</span>`;
  }
  return inline(raw);
}

function renderTable(lines: string[]) {
  const [head, ...body] = lines.filter((l) => !/^\s*\|(\s*:?-+:?\s*\|)+\s*$/.test(l)).map(splitRow);
  if (!head) return "";
  const th = head.map((c) => `<th>${inline(c)}</th>`).join("");
  const tb = body
    .map((r) => {
      const example = /^ejemplo/i.test(r[0] ?? "");
      return `<tr${example ? ' class="example"' : ""}>${head.map((_, i) => `<td>${example ? inline(r[i] ?? "") : cell(r[i] ?? "")}</td>`).join("")}</tr>`;
    })
    .join("");
  return `<table class="grid"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table>`;
}

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "ol" | "ul" | "abc"; items: { lead: string; extra: string[] }[] }
  | { kind: "table"; lines: string[] }
  | { kind: "script"; lines: string[] }
  | { kind: "heading"; text: string }
  | { kind: "purpose"; text: string }
  | { kind: "meta"; items: string[] }
  | { kind: "rule" };

function parse(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  const next = () => lines[i] ?? "";

  while (i < lines.length) {
    const line = next().trimEnd();
    const t = line.trim();
    if (!t) {
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(t)) {
      blocks.push({ kind: "rule" });
      i++;
      continue;
    }
    if (PURPOSE_LABEL.test(t)) {
      blocks.push({ kind: "purpose", text: t.replace(PURPOSE_LABEL, "") });
      i++;
      continue;
    }
    if (META_LABELS.test(t)) {
      const items: string[] = [];
      while (i < lines.length && META_LABELS.test(next().trim())) {
        items.push(next().trim());
        i++;
      }
      blocks.push({ kind: "meta", items });
      continue;
    }
    if (isTableLine(t)) {
      const rows: string[] = [];
      while (i < lines.length && isTableLine(next())) {
        rows.push(next());
        i++;
      }
      blocks.push({ kind: "table", lines: rows });
      continue;
    }
    // Guion: frases entre comillas y pausas "..." seguidas.
    if (/^["«“]/.test(t) || /^(\.\.\.|…)$/.test(t)) {
      const script: string[] = [];
      while (i < lines.length) {
        const s = next().trim();
        if (/^["«“]/.test(s) || /^(\.\.\.|…)$/.test(s)) {
          script.push(s);
          i++;
        } else if (!s && /^["«“]|^(\.\.\.|…)$/.test((lines[i + 1] ?? "").trim())) i++;
        else break;
      }
      blocks.push({ kind: "script", lines: script });
      continue;
    }
    const listMatch = /^(\d{1,2})[.)]\s+|^[-•*]\s+|^([A-H])[.)]\s+/;
    if (listMatch.test(t)) {
      const kind = /^\d/.test(t) ? "ol" : /^[A-H][.)]/.test(t) ? "abc" : "ul";
      const items: { lead: string; extra: string[] }[] = [];
      while (i < lines.length) {
        const s = next().trim();
        if (
          listMatch.test(s) &&
          (kind === "ol" ? /^\d/.test(s) : kind === "abc" ? /^[A-H][.)]/.test(s) : /^[-•*]/.test(s))
        ) {
          items.push({ lead: s.replace(listMatch, ""), extra: [] });
          i++;
        } else if (s && items.length && !listMatch.test(s) && !isTableLine(s) && !/:\s*$/.test(s) && kind === "ol") {
          // Líneas que siguen a un paso numerado (explicación, ejemplo) forman parte de él.
          items[items.length - 1].extra.push(s);
          i++;
        } else if (!s && kind === "ol" && /^\d{1,2}[.)]\s+/.test((lines[i + 1] ?? "").trim())) {
          i++;
        } else break;
      }
      blocks.push({ kind, items });
      continue;
    }
    // Línea corta que termina en ":" = encabezado de apartado.
    if (/:\s*$/.test(t) && t.length <= 70) {
      blocks.push({ kind: "heading", text: t.replace(/:\s*$/, "") });
      i++;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length) {
      const s = next().trim();
      if (!s || isTableLine(s) || listMatch.test(s) || PURPOSE_LABEL.test(s) || META_LABELS.test(s) || /^["«“]/.test(s))
        break;
      if (/:\s*$/.test(s) && s.length <= 70 && para.length) break;
      para.push(s);
      i++;
    }
    if (para.length) blocks.push({ kind: "p", lines: para });
    else i++;
  }
  return blocks;
}

const ICONS: Record<string, string> = {
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
  chat: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
  cross: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  pencil: '<path d="m4 20 4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="m14 7 3 3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9.5 9.5v10"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  note: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M9 11h6M9 14.5h6M9 18h3.5"/>',
};

export function icon(name: string) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ICONS.spark}</svg>`;
}

/** Icono y tono del apartado según su título. */
function sectionKind(title: string): { icon: string; tone: "neutral" | "yes" | "no" } {
  const t = title.toLowerCase();
  if (/dejo de|no hago|no hacer|evit|qué no/.test(t)) return { icon: "cross", tone: "no" };
  if (/qué sí|sí puedo|sí hago|cosas que hago|qué hago/.test(t)) return { icon: "check", tone: "yes" };
  if (/cómo se usa|cómo usar|pasos|instruccion|cómo hacer/.test(t)) return { icon: "list", tone: "neutral" };
  if (/frase|decir|guion|respuesta|diálogo/.test(t)) return { icon: "chat", tone: "neutral" };
  if (/ejemplo/.test(t)) return { icon: "bulb", tone: "neutral" };
  if (/marc|elij|elig|rellen|escrib|apunt/.test(t)) return { icon: "pencil", tone: "neutral" };
  if (/registro|semana|tabla/.test(t)) return { icon: "table", tone: "neutral" };
  return { icon: "spark", tone: "neutral" };
}

function renderBlock(b: Block, tone: "neutral" | "yes" | "no") {
  switch (b.kind) {
    case "purpose":
    case "meta":
      return "";
    case "heading":
      return "";
    case "rule":
      return "";
    case "table":
      return renderTable(b.lines);
    case "script":
      return `<div class="script"><span class="quote" aria-hidden="true">“</span>${b.lines
        .map((l) =>
          /^(\.\.\.|…)$/.test(l)
            ? '<p class="pause"><i></i><i></i><i></i><span>pausa</span></p>'
            : `<p class="say">${inline(l.replace(/^["«“]|["»”]$/g, ""))}</p>`,
        )
        .join("")}</div>`;
    case "ol":
      return `<ol class="steps">${b.items
        .map(
          (it, n) =>
            `<li><span class="num">${String(n + 1).padStart(2, "0")}</span><div><p class="lead">${inline(it.lead)}</p>${it.extra
              .map((e) => `<p class="${/^ejemplo/i.test(e) ? "ex" : "sub"}">${inline(e)}</p>`)
              .join("")}</div></li>`,
        )
        .join("")}</ol>`;
    case "abc":
      return `<ol class="options">${b.items
        .map((it, n) => `<li><span class="letter">${String.fromCharCode(65 + n)}</span><p>${inline(it.lead)}</p></li>`)
        .join("")}</ol>`;
    case "ul":
      return `<ul class="bullets ${tone}">${b.items
        .map(
          (it) =>
            `<li>${tone === "neutral" ? '<i class="dot"></i>' : icon(tone === "yes" ? "check" : "cross")}<span>${inline(it.lead)}</span></li>`,
        )
        .join("")}</ul>`;
    case "p": {
      const note = /^(escala|nota|fuente|adaptado)/i.test(b.lines[0] ?? "");
      if (note) return `<p class="note">${icon("note")}<span>${b.lines.map(inline).join("<br />")}</span></p>`;
      return `<p>${b.lines.map(inline).join("<br />")}</p>`;
    }
  }
}

/** Peso aproximado de un bloque en líneas impresas, para decidir si su apartado puede ir entero. */
function weight(b: Block) {
  switch (b.kind) {
    case "table":
      return b.lines.length * 2.5;
    case "script":
      return b.lines.length * 1.5;
    case "ol":
    case "abc":
    case "ul":
      return b.items.reduce((n, it) => n + 1.5 + it.extra.length, 0);
    case "p":
      return b.lines.length;
    default:
      return 0;
  }
}

/**
 * Agrupa en apartados: cada encabezado abre una tarjeta con su icono; lo anterior al primero va suelto.
 * Los apartados cortos no se parten entre páginas; los largos sí, repitiendo el borde de la tarjeta.
 */
function renderBody(blocks: Block[]) {
  const out: string[] = [];
  let current: { head: string; parts: string[]; w: number } | null = null;
  let tone: "neutral" | "yes" | "no" = "neutral";
  const flush = () => {
    if (!current) return;
    out.push(
      current.head.replace("{keep}", current.w <= 16 ? " keep" : "") + current.parts.join("") + "</div></section>",
    );
    current = null;
  };
  for (const b of blocks) {
    if (b.kind === "heading") {
      flush();
      const kind = sectionKind(b.text);
      tone = kind.tone;
      current = {
        head: `<section class="sec ${kind.tone}{keep}"><header><span class="badge">${icon(kind.icon)}</span><h2>${inline(b.text)}</h2></header><div class="sec-body">`,
        parts: [],
        w: 0,
      };
      continue;
    }
    if (b.kind === "rule") {
      flush();
      tone = "neutral";
      continue;
    }
    const html = renderBlock(b, tone);
    if (!html) continue;
    if (current) {
      current.parts.push(html);
      current.w += weight(b);
    } else out.push(`<div class="loose">${html}</div>`);
  }
  flush();
  return { html: out.join("\n") };
}

export type SheetParts = Sheet & { purpose: string | null; meta: { label: string; value: string }[] };

export function renderSheet(text: string): SheetParts {
  const lines = text.replace(/\r\n/g, "\n").trim().split("\n");
  const title = titleCase((lines.shift() ?? "").replace(/^#+\s*/, "").trim());
  // La línea "[nombre] · [fecha]" se convierte en los campos del pie.
  const blocks = parse(lines.filter((l) => !SIGNATURE.test(l.trim())));
  const purposeBlock = blocks.find((b) => b.kind === "purpose");
  const meta = blocks
    .filter((b): b is Extract<Block, { kind: "meta" }> => b.kind === "meta")
    .flatMap((b) => b.items)
    .map((m) => {
      const [label, ...rest] = m.split(":");
      return { label: inline(label.trim()), value: inline(rest.join(":").trim()) };
    });
  const { html } = renderBody(blocks);
  return { title, html, purpose: purposeBlock?.kind === "purpose" ? inline(purposeBlock.text) : null, meta };
}
