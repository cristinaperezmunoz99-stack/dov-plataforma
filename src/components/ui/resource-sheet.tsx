"use client";

import { useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { es } from "@/lib/i18n/es";
import { Button } from "./button";

const t = es.chat.sheet;

/**
 * ¿Este bloque ``` es un recurso para el paciente? Los recursos de El Taller llegan como texto
 * dentro de un bloque sin lenguaje. Los encargos a otros asistentes también van en bloque, pero no se imprimen.
 */
export function isPrintableResource(language: string | undefined, text: string) {
  if (language && !["text", "txt", "plain", "markdown", "md"].includes(language)) return false;
  if (/^\s*Encargo para\b/i.test(text)) return false;
  return text.trim().split("\n").length >= 3;
}

/** Separa el título (primera línea) del cuerpo, y conserva los saltos de línea del texto. */
function splitResource(text: string) {
  const lines = text.replace(/\r\n/g, "\n").trim().split("\n");
  const title = lines.shift()?.trim() ?? "";
  const body = lines
    .map((line) => (line.trim() === "" || line.trimStart().startsWith("|") ? line : `${line}  `))
    .join("\n");
  return { title, body };
}

/**
 * Plantilla de la casa para las fichas: A4, letra grande, colores de Darle Otra Vuelta.
 * Es un documento aparte (iframe), por eso aquí van valores de CSS propios y no los tokens de la app.
 */
const SHEET_CSS = `
@font-face{font-family:"Fraunces";src:url(/fonts/fichas/fraunces-latin-400-normal.woff2) format("woff2");font-weight:400}
@font-face{font-family:"Fraunces";src:url(/fonts/fichas/fraunces-latin-600-normal.woff2) format("woff2");font-weight:600 700}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-400-normal.woff2) format("woff2");font-weight:400}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-700-normal.woff2) format("woff2");font-weight:700}
@page{size:A4;margin:16mm 16mm 18mm}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;font-size:15pt;line-height:1.5;color:#222}
header{border-bottom:3px solid #5b49e0;padding-bottom:8pt;margin-bottom:14pt}
h1{font-family:"Fraunces",Georgia,serif;font-weight:600;font-size:24pt;line-height:1.15;margin:0;color:#3a2db0}
p{margin:0 0 9pt}
ol,ul{margin:0 0 10pt;padding-left:22pt}
li{margin-bottom:4pt}
strong{font-weight:700}
table{width:100%;border-collapse:collapse;margin:6pt 0 12pt;font-size:12.5pt;page-break-inside:auto}
th{background:#f1eafe;color:#3a2db0;text-align:left;font-weight:700}
th,td{border:1px solid #bc9bf3;padding:7pt 6pt;vertical-align:top}
tr{page-break-inside:avoid}
td{height:30pt}
blockquote{margin:0 0 9pt;padding-left:10pt;border-left:3px solid #bc9bf3}
hr{border:0;border-top:1px solid #efd6c9;margin:12pt 0}
code{font-family:inherit}
footer{margin-top:18pt;padding-top:6pt;border-top:1px solid #efd6c9;font-size:9.5pt;color:#5a4e49}
`;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

function buildDocument(title: string, bodyHtml: string) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${SHEET_CSS}</style></head><body><header><h1>${escapeHtml(title)}</h1></header><main>${bodyHtml}</main><footer>${escapeHtml(t.footer)}</footer></body></html>`;
}

/** Imprime el documento en un iframe oculto, sin scripts; el navegador ofrece «Guardar como PDF». */
async function printDocument(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(frame);
  try {
    await new Promise<void>((resolve) => {
      frame.onload = () => resolve();
      frame.srcdoc = html;
    });
    const win = frame.contentWindow;
    if (!win) throw new Error("no window");
    await win.document.fonts?.ready;
    win.focus();
    win.print();
  } finally {
    // print() bloquea hasta cerrar el diálogo en la mayoría de navegadores; se retira después.
    setTimeout(() => frame.remove(), 1000);
  }
}

export function ResourceSheet({ text, live = false, children }: { text: string; live?: boolean; children: ReactNode }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [printError, setPrintError] = useState(false);
  const { title, body } = splitResource(text);

  async function download() {
    setPrintError(false);
    setBusy(true);
    try {
      await printDocument(buildDocument(title, bodyRef.current?.innerHTML ?? ""));
    } catch {
      setPrintError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow text-primary">{t.label}</p>
        <Button type="button" onClick={download} disabled={live || busy}>
          {live ? t.preparing : t.download}
        </Button>
      </div>
      {children}
      {!live ? <p className="text-caption text-ink-muted">{printError ? t.blocked : t.hint}</p> : null}
      {/* Cuerpo de la ficha ya convertido a HTML seguro (sin HTML del asistente): se copia al documento impreso. */}
      <div ref={bodyRef} hidden>
        {!live ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
            {body}
          </ReactMarkdown>
        ) : null}
      </div>
    </div>
  );
}
