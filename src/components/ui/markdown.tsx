import { isValidElement, type ReactElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { PrintableSheet, isPrintableHtml } from "./printable-sheet";
import { ResourceSheet, isPrintableResource } from "./resource-sheet";

/**
 * Renderiza el markdown de las respuestas de los asistentes.
 * Seguro por defecto: no interpreta HTML (skipHtml) ni usa dangerouslySetInnerHTML.
 */
function codeOf(children: ReactNode): { language?: string; text: string } | null {
  if (!isValidElement(children)) return null;
  const props = (children as ReactElement<{ className?: string; children?: ReactNode }>).props;
  const text = typeof props.children === "string" ? props.children : null;
  if (text === null) return null;
  const language = /language-([\w-]+)/.exec(props.className ?? "")?.[1]?.toLowerCase();
  return { language, text };
}

function buildComponents(live: boolean, sheets: boolean): Components {
  return {
    h1: ({ children }) => <h3 className="mt-4 text-heading text-ink first:mt-0">{children}</h3>,
    h2: ({ children }) => <h3 className="mt-4 text-heading text-ink first:mt-0">{children}</h3>,
    h3: ({ children }) => <h4 className="mt-3 text-label text-ink first:mt-0">{children}</h4>,
    h4: ({ children }) => <h4 className="mt-3 text-label text-ink first:mt-0">{children}</h4>,
    p: ({ children }) => <p className="mt-2 first:mt-0">{children}</p>,
    ul: ({ children }) => <ul className="mt-2 list-disc space-y-1 pl-5">{children}</ul>,
    ol: ({ children }) => <ol className="mt-2 list-decimal space-y-1 pl-5">{children}</ol>,
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    blockquote: ({ children }) => (
      <blockquote className="mt-2 border-l-2 border-border-strong pl-3 text-ink-muted">{children}</blockquote>
    ),
    hr: () => <hr className="my-4 border-border" />,
    a: ({ children, href }) => (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">
        {children}
      </a>
    ),
    table: ({ children }) => (
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-body-sm">{children}</table>
      </div>
    ),
    th: ({ children }) => <th className="border border-border px-2 py-1 text-left font-semibold">{children}</th>,
    td: ({ children }) => <td className="border border-border px-2 py-1 align-top">{children}</td>,
    // Bloques ```: si es una ficha HTML (El Taller), se muestra y se descarga en PDF.
    // El resto (los encargos a otros asistentes) ajustan las líneas al ancho, nunca se salen.
    pre: ({ children }) => {
      const code = codeOf(children);
      if (code && isPrintableHtml(code.language, code.text)) {
        return <PrintableSheet html={code.text} live={live} />;
      }
      const block = (
        <pre className="mt-3 rounded-md border border-border bg-surface-sunken px-4 py-3 font-sans text-body-sm whitespace-pre-wrap wrap-break-word [&_code]:bg-transparent [&_code]:p-0">
          {children}
        </pre>
      );
      // Recursos de El Taller en texto: la plataforma les pone la plantilla y los descarga en PDF.
      if (sheets && code && isPrintableResource(code.language, code.text)) {
        return (
          <ResourceSheet text={code.text} live={live}>
            {block}
          </ResourceSheet>
        );
      }
      return block;
    },
    code: ({ children }) => (
      <code className="rounded-sm bg-surface-sunken px-1 text-body-sm wrap-break-word">{children}</code>
    ),
  };
}

const components = {
  static: buildComponents(false, false),
  live: buildComponents(true, false),
  staticSheets: buildComponents(false, true),
  liveSheets: buildComponents(true, true),
};

/**
 * `live`: la respuesta aún se está escribiendo (las fichas esperan a estar completas).
 * `sheets`: los bloques de texto que son recursos llevan el botón de descargar en PDF.
 */
export function Markdown({
  children,
  live = false,
  sheets = false,
}: {
  children: string;
  live?: boolean;
  sheets?: boolean;
}) {
  return (
    <div className="min-w-0 text-body text-ink wrap-break-word">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={components[`${live ? "live" : "static"}${sheets ? "Sheets" : ""}`]}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
