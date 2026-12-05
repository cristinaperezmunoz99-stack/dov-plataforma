"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { es } from "@/lib/i18n/es";

const t = es.cases.tabs;

export function CaseTabs({ caseId }: { caseId: string }) {
  const pathname = usePathname();
  const base = `/casos/${caseId}`;
  const tabs = [
    { label: t.summary, href: base, enabled: true },
    { label: t.memory, href: `${base}/memoria`, enabled: true },
    { label: t.resources, href: `${base}/recursos`, enabled: true },
    // Las conversaciones viven dentro de Asistentes (cada una bajo su asistente).
    { label: t.assistants, href: `${base}/asistentes`, enabled: true, also: `${base}/conversaciones` },
  ];

  return (
    <nav aria-label="Secciones del caso" className="flex gap-1 overflow-x-auto border-b border-border print:hidden">
      {tabs.map((tab) => {
        const active =
          tab.href === base
            ? pathname === base
            : pathname.startsWith(tab.href) || ("also" in tab && !!tab.also && pathname.startsWith(tab.also));
        if (!tab.enabled) {
          return (
            <span
              key={tab.label}
              title={t.soon}
              aria-disabled="true"
              className="cursor-not-allowed whitespace-nowrap px-3 py-2 text-label text-ink-muted opacity-60"
            >
              {tab.label}
            </span>
          );
        }
        return (
          <Link
            key={tab.label}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-3 px-4 py-3 text-label transition-colors ${
              active ? "border-primary font-semibold text-ink" : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
