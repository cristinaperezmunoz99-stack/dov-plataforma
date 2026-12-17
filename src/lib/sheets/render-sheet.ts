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
    (m) => `<span class="blank" style="min-width:${Math.min(Math.max(m.length * 3, 30), 150)}mm"></span>`,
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
        }
        else if (!s && /^["«“]|^(\.\.\.|…)$/.test((lines[i + 1] ?? "").trim())) i++;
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

function renderBlocks(blocks: Block[]) {
  return blocks
    .map((b) => {
      switch (b.kind) {
        case "purpose":
          return `<aside class="purpose"><span class="purpose-label">Para qué sirve</span><p>${inline(b.text)}</p></aside>`;
        case "meta":
          return `<ul class="meta">${b.items
            .map((m) => {
              const [label, ...rest] = m.split(":");
              return `<li><b>${inline(label)}</b>${inline(rest.join(":").trim())}</li>`;
            })
            .join("")}</ul>`;
        case "heading":
          return `<h2>${inline(b.text)}</h2>`;
        case "rule":
          return `<hr />`;
        case "table":
          return renderTable(b.lines);
        case "script":
          return `<div class="script">${b.lines
            .map((l) =>
              /^(\.\.\.|…)$/.test(l)
                ? '<p class="pause"><span>pausa</span></p>'
                : `<p class="say">${inline(l.replace(/^["«“]|["»”]$/g, ""))}</p>`,
            )
            .join("")}</div>`;
        case "ol":
          return `<ol class="steps">${b.items
            .map(
              (it, n) =>
                `<li><span class="num">${n + 1}</span><div><p class="lead">${inline(it.lead)}</p>${it.extra
                  .map((e) => `<p>${inline(e)}</p>`)
                  .join("")}</div></li>`,
            )
            .join("")}</ol>`;
        case "abc":
          return `<ol class="options">${b.items
            .map(
              (it, n) => `<li><span class="letter">${String.fromCharCode(65 + n)}</span><p>${inline(it.lead)}</p></li>`,
            )
            .join("")}</ol>`;
        case "ul":
          return `<ul class="bullets">${b.items.map((it) => `<li>${inline(it.lead)}</li>`).join("")}</ul>`;
        case "p": {
          const note = /^(escala|nota|fuente|adaptado)/i.test(b.lines[0] ?? "");
          return `<p${note ? ' class="note"' : ""}>${b.lines.map(inline).join("<br />")}</p>`;
        }
      }
    })
    .join("\n");
}

export function renderSheet(text: string): Sheet {
  const lines = text.replace(/\r\n/g, "\n").trim().split("\n");
  const title = titleCase((lines.shift() ?? "").replace(/^#+\s*/, "").trim());
  // La línea "[nombre] · [fecha]" se convierte en los campos del pie.
  const body = lines.filter((l) => !SIGNATURE.test(l.trim()));
  return { title, html: renderBlocks(parse(body)) };
}
