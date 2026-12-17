import { renderSheet } from "./render-sheet";

/**
 * Documento A4 de una ficha: cabecera de marca, título, "Para qué sirve" destacado, pasos numerados,
 * tablas para rellenar, guiones con pausas y pie con nombre y fecha.
 * Es un documento aparte (se imprime en un iframe), por eso lleva su propio CSS y colores de la marca.
 *
 * Márgenes: @page sin margen (así el navegador no añade la URL ni la fecha) y una tabla exterior cuya
 * cabecera y pie vacíos se repiten en cada página, para que todas tengan el mismo aire arriba y abajo.
 */

const LOGO = `<svg viewBox="198 94 476 436" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="16"><ellipse cx="363" cy="311" rx="151" ry="206"/><ellipse cx="469" cy="311" rx="81" ry="206"/><ellipse cx="562" cy="311" rx="48" ry="206"/><ellipse cx="646" cy="311" rx="14" ry="206"/></g></svg>`;

const CSS = `
@font-face{font-family:"Instrument Serif";src:url(/fonts/fichas/instrument-serif-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal}
@font-face{font-family:"Instrument Serif";src:url(/fonts/fichas/instrument-serif-latin-400-italic.woff2) format("woff2");font-weight:400;font-style:italic}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-400-normal.woff2) format("woff2");font-weight:400}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-700-normal.woff2) format("woff2");font-weight:700}
:root{--ink:#222;--muted:#5a4e49;--violet:#5b49e0;--violet-deep:#3a2db0;--lav:#bc9bf3;--lav-soft:#efe8fd;--peach:#fff1eb;--peach-line:#efd6c9;--lime:#aadd66}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#fff}
body{margin:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;font-size:13pt;line-height:1.5;color:var(--ink)}
.page{width:210mm;border-collapse:collapse}
.page>thead td{height:14mm}
.page>tfoot td{height:16mm}
.page td.content{padding:0 17mm;vertical-align:top}
.running{position:fixed;left:17mm;right:17mm;bottom:7mm;display:flex;justify-content:space-between;align-items:center;font-size:8.5pt;color:var(--muted);letter-spacing:.02em}
.running .brand{display:flex;align-items:center;gap:5pt;color:var(--violet)}
.running svg{width:12pt;height:11pt}

.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10mm}
.brand-big{display:flex;align-items:center;gap:8pt;color:var(--violet)}
.brand-big svg{width:24pt;height:22pt}
.brand-big span{font-size:9.5pt;line-height:1.15;color:var(--ink);letter-spacing:.01em}
.brand-big b{display:block;font-size:10.5pt}
.tag{font-size:8.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--violet-deep);background:var(--lav-soft);padding:4pt 9pt;border-radius:99pt}

.hero{position:relative;background:var(--peach);border-radius:14pt;padding:12mm 12mm 10mm;margin-bottom:8mm;overflow:hidden}
.hero .rings{position:absolute;right:-30mm;top:-10mm;width:70mm;height:64mm;color:var(--lav);opacity:.35}
.hero .rings svg{width:100%;height:100%}
h1{position:relative;font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:34pt;line-height:1.02;letter-spacing:-.01em;margin:0;max-width:128mm;color:var(--ink)}
h1::after{content:"";display:block;width:22mm;height:4pt;border-radius:4pt;background:var(--lime);margin-top:5mm}

.purpose{position:relative;display:flex;gap:10pt;background:var(--lav-soft);border-radius:12pt;padding:11pt 14pt;margin:0 0 7mm;break-inside:avoid}
.purpose-label{flex:none;font-size:8.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--violet-deep);padding-top:3pt;width:24mm}
.purpose p{margin:0;font-size:14pt}

.meta{list-style:none;display:flex;flex-wrap:wrap;gap:6pt;padding:0;margin:-3mm 0 7mm}
.meta li{border:1.2pt solid var(--peach-line);border-radius:99pt;padding:3pt 10pt;font-size:11pt}
.meta b{color:var(--violet-deep);margin-right:4pt}

h2{display:flex;align-items:center;gap:8pt;font-size:10pt;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--violet);margin:8mm 0 4mm;break-after:avoid}
h2::after{content:"";flex:1;height:1pt;background:var(--peach-line)}
p{margin:0 0 4mm}
hr{border:0;border-top:1pt dashed var(--peach-line);margin:7mm 0}
strong{font-weight:700}

.steps{list-style:none;padding:0;margin:0 0 6mm;display:grid;gap:4mm}
.steps li{display:flex;gap:10pt;align-items:flex-start;break-inside:avoid}
.num{flex:none;width:22pt;height:22pt;border-radius:50%;background:var(--violet);color:#fff;font-weight:700;font-size:11pt;display:flex;align-items:center;justify-content:center;margin-top:1pt}
.steps p{margin:0 0 1.5mm}
.steps .lead{font-weight:400}
.steps li>div>p+p{color:var(--muted)}

.options{list-style:none;padding:0;margin:0 0 6mm;display:grid;gap:3mm}
.options li{display:flex;gap:10pt;align-items:center;border:1.2pt solid var(--peach-line);border-radius:10pt;padding:8pt 12pt;break-inside:avoid}
.options p{margin:0}
.letter{flex:none;width:20pt;height:20pt;border-radius:50%;border:1.5pt solid var(--violet);color:var(--violet);font-weight:700;font-size:10pt;display:flex;align-items:center;justify-content:center}

.bullets{padding:0;margin:0 0 6mm;list-style:none}
.bullets li{position:relative;padding-left:16pt;margin-bottom:2.5mm;break-inside:avoid}
.bullets li::before{content:"";position:absolute;left:2pt;top:.55em;width:7pt;height:7pt;border-radius:50%;background:var(--lime)}

.script{border-left:3pt solid var(--lav);padding:2mm 0 2mm 8mm;margin:0 0 6mm}
.say{font-size:14pt;margin:0 0 1mm}
.pause{display:flex;align-items:center;gap:8pt;margin:1.5mm 0 2.5mm;color:var(--lav);font-size:8pt;text-transform:uppercase;letter-spacing:.2em}
.pause::before,.pause::after{content:"";height:1pt;width:10mm;background:currentColor;opacity:.6}

table.grid{width:100%;border-collapse:separate;border-spacing:0;border:1.2pt solid var(--peach-line);border-radius:10pt;overflow:hidden;margin:2mm 0 6mm;font-size:11pt}
table.grid th{background:var(--violet);color:#fff;text-align:left;font-weight:700;padding:7pt 8pt;font-size:10pt}
table.grid td{padding:7pt 8pt;height:13mm;vertical-align:top;border-top:1pt solid var(--peach-line)}
table.grid td+td,table.grid th+th{border-left:1pt solid var(--peach-line)}
table.grid th+th{border-left-color:rgba(255,255,255,.25)}
table.grid tr.example td{background:var(--peach);height:auto;color:var(--muted);font-style:italic}
table.grid tr{break-inside:avoid}

.box{display:inline-block;width:12pt;height:12pt;border:1.5pt solid var(--violet);border-radius:3pt;vertical-align:-2pt;margin-right:5pt}
.box.on{background:var(--violet)}
.blank{display:inline-block;border-bottom:1.2pt solid var(--ink);height:1.1em;vertical-align:bottom;margin:0 2pt}
.fill{color:var(--muted);border-bottom:1pt dotted var(--muted)}
.scale{display:inline-flex;gap:1.5pt;white-space:nowrap}
.scale i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:12.5pt;height:12.5pt;border:1pt solid var(--lav);border-radius:50%;font-size:7.5pt;color:var(--muted)}
.scale i.on{background:var(--violet);border-color:var(--violet);color:#fff;font-weight:700}
.opts{display:flex;flex-direction:column;gap:3pt;font-size:10pt}\n.opts>span{white-space:nowrap}
.opts .box{width:10pt;height:10pt;margin-right:4pt}
.note{font-size:9.5pt;color:var(--muted)}
.circled{display:inline-flex;align-items:center;justify-content:center;width:17pt;height:17pt;border:1.5pt solid var(--violet);border-radius:50%;color:var(--violet);font-weight:700}

.sign{display:flex;gap:12mm;margin-top:10mm;break-inside:avoid}
.sign div{flex:1;font-size:10pt;color:var(--muted)}
.sign span{display:block;border-bottom:1.2pt solid var(--ink);height:9mm}
`;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

export type SheetLabels = { brand: string; tag: string; name: string; date: string; footer: string };

export function buildSheetDocument(text: string, labels: SheetLabels) {
  const { title, html } = renderSheet(text);
  const doc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${CSS}</style></head><body>
<div class="running"><span class="brand">${LOGO}${escapeHtml(labels.brand)}</span><span>${escapeHtml(labels.footer)}</span></div>
<table class="page"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td class="content">
<div class="top"><div class="brand-big">${LOGO}<span><b>${escapeHtml(labels.brand)}</b></span></div><span class="tag">${escapeHtml(labels.tag)}</span></div>
<header class="hero"><div class="rings">${LOGO}</div><h1>${escapeHtml(title)}</h1></header>
<main>${html}</main>
<div class="sign"><div><span></span>${escapeHtml(labels.name)}</div><div><span></span>${escapeHtml(labels.date)}</div></div>
</td></tr></tbody></table></body></html>`;
  return { title, doc };
}
