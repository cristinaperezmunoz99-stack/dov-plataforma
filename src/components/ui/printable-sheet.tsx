"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { es } from "@/lib/i18n/es";
import { Button } from "./button";

const t = es.chat.sheet;

/** Ancho de una página A4 a 96 ppp: la ficha se dibuja a tamaño real y se escala para caber. */
const A4_WIDTH_PX = 794;
const PREVIEW_MAX_HEIGHT_PX = 560;

const FONT_FACES = `
@font-face{font-family:"Fraunces";src:url(/fonts/fichas/fraunces-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:block}
@font-face{font-family:"Fraunces";src:url(/fonts/fichas/fraunces-latin-600-normal.woff2) format("woff2");font-weight:600 700;font-display:block}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:block}
@font-face{font-family:"Atkinson Hyperlegible";src:url(/fonts/fichas/atkinson-hyperlegible-latin-700-normal.woff2) format("woff2");font-weight:700;font-display:block}
`;

/** ¿Este bloque de código es una ficha HTML lista para imprimir? */
export function isPrintableHtml(language: string | undefined, text: string) {
  if (language === "html") return /<(?:!doctype|html|body|div|style)\b/i.test(text);
  return /^\s*(?:<!doctype html|<html\b)/i.test(text) || /<div class=["']hoja["']/i.test(text);
}

/**
 * Limpia el HTML que escribe el asistente. Es una segunda barrera: el iframe ya va sin scripts
 * (sandbox sin allow-scripts) y la CSP de la página impide cargar nada de fuera.
 */
function sanitize(html: string) {
  return html
    .replace(/<script\b[\s\S]*?(?:<\/script>|$)/gi, "")
    .replace(/<(iframe|object|embed|frame|frameset|base|form)\b[\s\S]*?(?:<\/\1>|>)/gi, "")
    .replace(/<(link|meta)\b[^>]*>/gi, "")
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");
}

function buildDocument(html: string) {
  const clean = sanitize(html);
  const head = `<meta charset="utf-8"><style>${FONT_FACES}</style>`;
  if (/<head[^>]*>/i.test(clean)) return clean.replace(/<head([^>]*)>/i, `<head$1>${head}`);
  if (/<html[^>]*>/i.test(clean)) return clean.replace(/<html([^>]*)>/i, `<html$1><head>${head}</head>`);
  return `<!doctype html><html lang="es"><head>${head}</head><body>${clean}</body></html>`;
}

export function PrintableSheet({ html, live = false }: { html: string; live?: boolean }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [docHeight, setDocHeight] = useState(1123);
  const [printError, setPrintError] = useState(false);
  const srcDoc = useMemo(() => (live ? "" : buildDocument(html)), [html, live]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const update = () => setScale(Math.min(1, box.clientWidth / A4_WIDTH_PX));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const measure = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (doc?.documentElement) setDocHeight(doc.documentElement.scrollHeight);
  }, []);

  function download() {
    setPrintError(false);
    try {
      const win = frameRef.current?.contentWindow;
      if (!win) throw new Error("no window");
      win.focus();
      win.print();
    } catch {
      setPrintError(true);
    }
  }

  if (live) {
    return (
      <div className="mt-3 rounded-md border border-border bg-surface-sunken px-4 py-3 text-body-sm text-ink-muted">
        {t.preparing}
      </div>
    );
  }

  const visibleHeight = Math.min(docHeight * scale, PREVIEW_MAX_HEIGHT_PX);

  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow text-primary">{t.label}</p>
        <Button type="button" onClick={download}>
          {t.download}
        </Button>
      </div>
      <div
        ref={boxRef}
        className="overflow-y-auto overflow-x-hidden rounded-md border border-border bg-surface-sunken"
        style={{ height: visibleHeight }}
      >
        {/* La escala no cambia el espacio que ocupa el iframe: este marco lo ajusta al tamaño visible. */}
        <div className="overflow-hidden" style={{ width: A4_WIDTH_PX * scale, height: docHeight * scale }}>
          <iframe
            ref={frameRef}
            title={t.label}
            srcDoc={srcDoc}
            onLoad={measure}
            // Sin allow-scripts: el HTML del asistente nunca ejecuta código.
            // allow-same-origin permite medir e imprimir desde aquí; allow-modals, la ventana de impresión.
            sandbox="allow-same-origin allow-modals"
            className="block origin-top-left border-0 bg-surface"
            style={{
              width: A4_WIDTH_PX,
              height: docHeight,
              transform: `scale(${scale})`,
            }}
          />
        </div>
      </div>
      <p className="text-caption text-ink-muted">{printError ? t.blocked : t.hint}</p>
    </div>
  );
}
