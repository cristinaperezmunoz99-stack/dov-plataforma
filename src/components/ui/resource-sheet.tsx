"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { es } from "@/lib/i18n/es";
import { buildSheetDocument } from "@/lib/sheets/sheet-document";
import { Button } from "./button";

const t = es.chat.sheet;

/** Ancho y alto de una página A4 a 96 ppp: la vista previa se dibuja a tamaño real y se escala. */
const A4_W = 794;
const A4_H = 1123;
const PREVIEW_MAX_H = 440;

/**
 * ¿Este bloque ``` es un recurso para el paciente? Los recursos de El Taller llegan como texto
 * dentro de un bloque sin lenguaje. Los encargos a otros asistentes también van en bloque, pero no se imprimen.
 */
export function isPrintableResource(language: string | undefined, text: string) {
  if (language && !["text", "txt", "plain", "markdown", "md"].includes(language)) return false;
  if (/^\s*Encargo para\b/i.test(text)) return false;
  return text.trim().split("\n").length >= 3;
}

const LABELS = {
  brand: t.brand,
  tag: t.tag,
  purpose: t.purpose,
  closeTitle: t.closeTitle,
  name: t.signName,
  date: t.signDate,
  footer: t.footer,
  site: t.site,
};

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
  const [busy, setBusy] = useState(false);
  const [printError, setPrintError] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const sheet = useMemo(() => (live ? null : buildSheetDocument(text, LABELS)), [text, live]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(entry.contentRect.width / A4_W, 1)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [sheet]);

  async function download() {
    if (!sheet) return;
    setPrintError(false);
    setBusy(true);
    try {
      await printDocument(sheet.doc);
    } catch {
      setPrintError(true);
    } finally {
      setBusy(false);
    }
  }

  if (!sheet) {
    return (
      <div className="mt-3 flex flex-col gap-2">
        <p className="eyebrow text-primary">{t.preparing}</p>
        {children}
      </div>
    );
  }

  const previewH = Math.min(A4_H * scale, PREVIEW_MAX_H);

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-lg border border-border bg-surface-sunken p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="eyebrow text-primary">
          {t.label} · {sheet.title}
        </p>
        <Button type="button" onClick={download} disabled={busy}>
          {t.download}
        </Button>
      </div>

      <div
        ref={boxRef}
        className="relative w-full overflow-hidden rounded-md bg-surface shadow-md"
        style={{ height: previewH }}
      >
        <iframe
          title={sheet.title}
          srcDoc={sheet.doc}
          sandbox="allow-same-origin"
          tabIndex={-1}
          className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
          style={{ width: A4_W, height: A4_H, transform: `scale(${scale})` }}
        />
        {A4_H * scale > PREVIEW_MAX_H ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-surface to-transparent" />
        ) : null}
      </div>

      <p className="px-1 text-caption text-ink-muted">{printError ? t.blocked : t.hint}</p>
      <details className="px-1">
        <summary className="cursor-pointer text-caption font-semibold text-ink-muted">{t.asText}</summary>
        {children}
      </details>
    </div>
  );
}
