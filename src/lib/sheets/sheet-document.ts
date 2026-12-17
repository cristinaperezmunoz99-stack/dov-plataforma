import { icon, renderSheet } from "./render-sheet";

/**
 * Documento A4 de una ficha de El Taller, con la identidad de Darle Otra Vuelta.
 *
 * - Primera página: banda de cabecera a sangre (violeta) con título, para qué sirve y duración.
 * - Cuerpo: cada apartado es una tarjeta con icono; pasos numerados, opciones, guiones con pausas,
 *   tablas con casillas y escalas para rodear, huecos para escribir.
 * - Cierre: espacio para comentar en la próxima sesión, nombre y fecha.
 * - Pie en todas las páginas.
 *
 * @page va sin margen (así el navegador no imprime la URL ni la fecha). La tabla exterior repite una
 * cabecera y un pie vacíos en cada página para dejar el mismo aire arriba y abajo.
 */

const LOGO = `<svg viewBox="198 94 476 436" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="16"><ellipse cx="363" cy="311" rx="151" ry="206"/><ellipse cx="469" cy="311" rx="81" ry="206"/><ellipse cx="562" cy="311" rx="48" ry="206"/><ellipse cx="646" cy="311" rx="14" ry="206"/></g></svg>`;

const CSS = `
@font-face{font-family:"Instrument Serif";src:url(/fonts/fichas/instrument-serif-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal}
@font-face{font-family:"Instrument Serif";src:url(/fonts/fichas/instrument-serif-latin-400-italic.woff2) format("woff2");font-weight:400;font-style:italic}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-400-normal.woff2) format("woff2");font-weight:400}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-700-normal.woff2) format("woff2");font-weight:700}
:root{--ink:#1f1d2b;--muted:#5d5869;--violet:#5b49e0;--deep:#2e2391;--lav:#bc9bf3;--lav-soft:#f1ebfe;--lav-line:#e2d7fb;--peach:#fff4ef;--peach-line:#f1dcd1;--lime:#aadd66;--yes:#3f7a1f;--yes-soft:#eef7e0;--no:#c2410c;--no-soft:#fff1e8}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#fff}
body{margin:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;font-size:12.5pt;line-height:1.5;color:var(--ink)}
svg{display:block}

/* ---------- cabecera a sangre ---------- */
.band{position:relative;overflow:hidden;color:#fff;padding:11mm 17mm 10mm;background:
  radial-gradient(120% 140% at 100% 0%,#7d69ff 0%,rgba(125,105,255,0) 55%),
  linear-gradient(135deg,var(--deep) 0%,var(--violet) 100%)}
.band .rings{position:absolute;right:-26mm;top:-8mm;width:96mm;height:88mm;color:#fff;opacity:.13}
.band .rings svg{width:100%;height:100%}
.band .rings.two{right:auto;left:-40mm;top:auto;bottom:-56mm;width:70mm;height:64mm;opacity:.07}
.band-top{position:relative;display:flex;justify-content:space-between;align-items:center;margin-bottom:10mm}
.brand{display:flex;align-items:center;gap:7pt;font-size:9.5pt;font-weight:700;letter-spacing:.02em}
.brand svg{width:22pt;height:20pt}
.kind{font-size:8pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase;background:var(--lime);color:var(--ink);padding:4.5pt 10pt;border-radius:99pt}
h1{position:relative;font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:40pt;line-height:1;letter-spacing:-.01em;margin:0 0 6mm;max-width:150mm}
.purpose{position:relative;display:flex;gap:9pt;align-items:flex-start;max-width:150mm;font-size:13pt;line-height:1.45;color:rgba(255,255,255,.92)}
.purpose svg{flex:none;width:16pt;height:16pt;margin-top:2pt;color:var(--lime)}
.purpose b{display:block;font-size:8pt;letter-spacing:.16em;text-transform:uppercase;color:var(--lav);margin-bottom:1pt}
.purpose .fill{color:#fff;border-bottom-color:rgba(255,255,255,.6)}
.meta{position:relative;display:flex;flex-wrap:wrap;gap:6pt;margin-top:7mm}
.meta span{display:inline-flex;align-items:center;gap:5pt;background:rgba(255,255,255,.12);border:1pt solid rgba(255,255,255,.22);border-radius:99pt;padding:3.5pt 10pt;font-size:10pt}
.meta svg{width:11pt;height:11pt;color:var(--lime)}
.meta b{color:#fff}

/* ---------- paginado ---------- */
.page{width:210mm;border-collapse:collapse}
.page>thead td{height:10mm}
.page>tfoot td{height:18mm}
.page td.content{padding:0 17mm;vertical-align:top}
.running{position:fixed;left:17mm;right:17mm;bottom:8mm;display:flex;justify-content:space-between;align-items:center;padding-top:3mm;border-top:1pt solid var(--lav-line);font-size:8pt;color:var(--muted);letter-spacing:.03em}
.running .b{display:flex;align-items:center;gap:5pt;color:var(--violet);font-weight:700}
.running svg{width:11pt;height:10pt}

/* ---------- apartados ---------- */
.sec{border:1pt solid var(--lav-line);border-radius:14pt;padding:5.5mm 7mm 2.5mm;margin:0 0 5mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.sec.keep{break-inside:avoid}
.sec>header{display:flex;align-items:center;gap:9pt;margin-bottom:4.5mm;break-after:avoid}
.badge{flex:none;width:26pt;height:26pt;border-radius:9pt;background:var(--lav-soft);color:var(--violet);display:flex;align-items:center;justify-content:center}
.badge svg{width:15pt;height:15pt}
.sec.yes .badge{background:var(--yes-soft);color:var(--yes)}
.sec.no .badge{background:var(--no-soft);color:var(--no)}
h2{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:19pt;line-height:1.1;margin:0}
.loose{margin:0 0 6mm}
p{margin:0 0 3.5mm}

.steps{list-style:none;padding:0;margin:0 0 3mm}
.steps li{display:flex;gap:12pt;padding:3.5mm 0;border-top:1pt dashed var(--lav-line);break-inside:avoid}
.steps li:first-child{border-top:0;padding-top:0}
.num{flex:none;font-family:"Instrument Serif",Georgia,serif;font-size:24pt;line-height:.9;color:var(--violet);width:24pt}
.steps p{margin:0 0 1.2mm}
.steps .lead{font-weight:700}
.steps .sub{color:var(--muted)}
.steps .ex{display:inline-block;background:var(--peach);border-radius:8pt;padding:2.5pt 8pt;font-size:11.5pt}

.options{list-style:none;padding:0;margin:0 0 3mm;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:3mm}
.options li{display:flex;gap:9pt;align-items:center;background:var(--peach);border-radius:10pt;padding:9pt 11pt;break-inside:avoid}
.options p{margin:0}
.letter{flex:none;width:20pt;height:20pt;border-radius:50%;background:#fff;border:1.5pt solid var(--violet);color:var(--violet);font-weight:700;font-size:9.5pt;display:flex;align-items:center;justify-content:center}

.bullets{list-style:none;padding:0;margin:0 0 3mm}
.bullets li{display:flex;gap:9pt;align-items:flex-start;margin-bottom:2.5mm;break-inside:avoid}
.bullets .dot{flex:none;width:7pt;height:7pt;border-radius:50%;background:var(--lime);margin-top:.55em}
.bullets svg{flex:none;width:14pt;height:14pt;margin-top:2pt}
.bullets.yes svg{color:var(--yes)}
.bullets.no svg{color:var(--no)}

.script{position:relative;background:var(--peach);border-radius:12pt;padding:7mm 8mm 4mm 14mm;margin:0 0 3mm}
.script .quote{position:absolute;left:5mm;top:1mm;font-family:"Instrument Serif",Georgia,serif;font-size:46pt;line-height:1;color:var(--lav)}
.say{font-size:13pt;margin:0 0 .5mm;break-inside:avoid}
.pause{display:flex;align-items:center;gap:4pt;margin:1mm 0 1.8mm;color:var(--lav)}
.pause i{width:4pt;height:4pt;border-radius:50%;background:currentColor}
.pause span{margin-left:5pt;font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase}

table.grid{width:100%;border-collapse:separate;border-spacing:0;border:1pt solid var(--lav-line);border-radius:11pt;overflow:hidden;margin:1mm 0 4mm;font-size:10.5pt}
table.grid th{background:var(--deep);color:#fff;text-align:left;font-weight:700;padding:7pt 8pt;font-size:9.5pt;letter-spacing:.02em}
table.grid td{padding:7pt 8pt;height:14mm;vertical-align:top;border-top:1pt solid var(--lav-line)}
table.grid tbody tr:nth-child(even) td{background:#fbf9ff}
table.grid td+td,table.grid th+th{border-left:1pt solid var(--lav-line)}
table.grid th+th{border-left-color:rgba(255,255,255,.18)}
table.grid tr.example td{background:var(--peach);height:auto;color:var(--muted);font-style:italic}
table.grid tr{break-inside:avoid}

.box{display:inline-block;width:11pt;height:11pt;border:1.4pt solid var(--violet);border-radius:3pt;vertical-align:-2pt;margin-right:5pt;background:#fff}
.box.on{background:var(--violet)}
.blank{display:inline-block;max-width:100%;border-bottom:1.1pt solid var(--ink);height:1.1em;vertical-align:bottom;margin:0 2pt}
.fill{color:var(--muted);border-bottom:1pt dotted var(--muted)}
.circled{display:inline-flex;align-items:center;justify-content:center;width:16pt;height:16pt;border:1.4pt solid var(--violet);border-radius:50%;color:var(--violet);font-weight:700}
.scale{display:inline-flex;gap:1.5pt;white-space:nowrap}
.scale i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:12.5pt;height:12.5pt;border:1pt solid var(--lav);border-radius:50%;font-size:7.5pt;color:var(--muted);background:#fff}
.scale i.on{background:var(--violet);border-color:var(--violet);color:#fff;font-weight:700}
.opts{display:flex;flex-direction:column;gap:3pt;font-size:10pt}
.opts>span{white-space:nowrap}
.opts .box{width:10pt;height:10pt;margin-right:4pt}
.note{display:flex;gap:6pt;align-items:flex-start;font-size:9.5pt;color:var(--muted)}
.note svg{flex:none;width:12pt;height:12pt;margin-top:1pt;color:var(--lav)}

/* ---------- cierre ---------- */
.close{break-inside:avoid;margin-top:1mm;background:var(--lav-soft);border-radius:14pt;padding:5mm 7mm}
.close h3{display:flex;align-items:center;gap:8pt;font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:16pt;margin:0 0 2mm;color:var(--deep)}
.close h3 svg{width:15pt;height:15pt;color:var(--violet)}
.close .lines i{display:block;height:8mm;border-bottom:1pt solid var(--lav)}
.sign{display:flex;gap:10mm;margin-top:4mm}
.sign div{flex:1;font-size:9pt;color:var(--muted);letter-spacing:.04em;text-transform:uppercase}
.sign span{display:block;border-bottom:1.1pt solid var(--ink);height:8mm;margin-bottom:1.5mm}
`;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

export type SheetLabels = {
  brand: string;
  tag: string;
  purpose: string;
  closeTitle: string;
  name: string;
  date: string;
  footer: string;
  site: string;
};

export function buildSheetDocument(text: string, labels: SheetLabels) {
  const { title, html, purpose, meta } = renderSheet(text);
  const e = escapeHtml;
  const doc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${e(title)}</title><style>${CSS}</style></head><body>
<div class="running"><span class="b">${LOGO}${e(labels.brand)}</span><span>${e(labels.footer)}</span><span>${e(labels.site)}</span></div>
<header class="band">
  <div class="rings">${LOGO}</div><div class="rings two">${LOGO}</div>
  <div class="band-top"><span class="brand">${LOGO}${e(labels.brand)}</span><span class="kind">${e(labels.tag)}</span></div>
  <h1>${e(title)}</h1>
  ${purpose ? `<div class="purpose">${icon("target")}<div><b>${e(labels.purpose)}</b>${purpose}</div></div>` : ""}
  ${meta.length ? `<div class="meta">${meta.map((m) => `<span>${icon("clock")}<b>${m.label}</b> ${m.value}</span>`).join("")}</div>` : ""}
</header>
<table class="page"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td class="content">
<main>${html}</main>
<aside class="close"><h3>${icon("pencil")}${e(labels.closeTitle)}</h3><div class="lines"><i></i><i></i></div>
<div class="sign"><div><span></span>${e(labels.name)}</div><div><span></span>${e(labels.date)}</div></div></aside>
</td></tr></tbody></table></body></html>`;
  return { title, doc };
}
