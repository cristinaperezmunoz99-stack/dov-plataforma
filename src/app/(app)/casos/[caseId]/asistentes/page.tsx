import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { AssistantEmblem } from "@/modules/assistants/components/assistant-emblem";
import { es } from "@/lib/i18n/es";
import { listActiveAssistants } from "@/modules/assistants/queries";
import { formatDate } from "@/modules/cases/format";
import { startConversation } from "@/modules/conversations/actions";
import { listConversations } from "@/modules/conversations/queries";

const t = es.assistants;
/** Conversaciones visibles bajo cada asistente; el resto, desplegando. */
const VISIBLE = 3;

type Conversation = Awaited<ReturnType<typeof listConversations>>[number];

function ConversationLink({
  caseId,
  cv,
  showAssistant = false,
}: {
  caseId: string;
  cv: Conversation;
  showAssistant?: boolean;
}) {
  return (
    <li>
      <Link
        href={`/casos/${caseId}/conversaciones/${cv.id}`}
        className="flex items-center justify-between gap-4 rounded-md px-3 py-2 transition-colors hover:bg-surface-sunken"
      >
        <span className="min-w-0 truncate text-body-sm text-ink">
          {showAssistant ? <span className="text-label">{cv.assistant_name} · </span> : null}
          {cv.title || es.conversations.untitled}
        </span>
        <span className="shrink-0 text-caption text-ink-muted">{formatDate(cv.updated_at)}</span>
      </Link>
    </li>
  );
}

function ConversationList({ caseId, items }: { caseId: string; items: Conversation[] }) {
  const first = items.slice(0, VISIBLE);
  const rest = items.slice(VISIBLE);
  return (
    <div className="border-t border-border pt-3">
      <p className="eyebrow px-3 text-ink-muted">{t.previous}</p>
      <ul className="mt-1">
        {first.map((cv) => (
          <ConversationLink key={cv.id} caseId={caseId} cv={cv} />
        ))}
      </ul>
      {rest.length ? (
        <details className="mt-1">
          <summary className="cursor-pointer px-3 py-1 text-label text-primary">{t.showAll(items.length)}</summary>
          <ul>
            {rest.map((cv) => (
              <ConversationLink key={cv.id} caseId={caseId} cv={cv} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

export default async function AssistantsPage({ params }: PageProps<"/casos/[caseId]/asistentes">) {
  const { caseId } = await params;
  const [assistants, conversations] = await Promise.all([listActiveAssistants(), listConversations(caseId)]);

  const byAssistant = new Map<string, Conversation[]>();
  for (const cv of conversations) {
    const list = byAssistant.get(cv.assistant_id) ?? [];
    list.push(cv);
    byAssistant.set(cv.assistant_id, list);
  }
  const shown = new Set(assistants.map((a) => a.id));
  // Conversaciones de asistentes desactivados u ocultos: no se pierden, quedan aparte.
  const others = conversations.filter((cv) => !shown.has(cv.assistant_id));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-sm text-ink-muted">{t.description}</p>
      {assistants.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface px-6 py-8 text-body text-ink-muted">{t.empty}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {assistants.map((a) => {
            const own = byAssistant.get(a.id) ?? [];
            return (
              <li key={a.id} className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface">
                <AssistantEmblem slug={a.slug} />
                <div className="flex flex-1 flex-col gap-4 p-6">
                  <div>
                    {a.tagline ? <p className="eyebrow text-primary">{a.tagline}</p> : null}
                    <h2 className="mt-1 text-heading text-ink">{a.name}</h2>
                    <p className="mt-2 text-body-sm text-ink">{a.description}</p>
                  </div>
                  {a.usage_tips ? (
                    <div className="rounded-md bg-surface-sunken px-4 py-3">
                      <p className="eyebrow text-ink-muted">{t.howTo}</p>
                      <div className="mt-1 text-body-sm">
                        <Markdown>{a.usage_tips}</Markdown>
                      </div>
                    </div>
                  ) : null}
                  <form action={startConversation.bind(null, caseId, a.id)} className="mt-auto">
                    <Button type="submit">{t.start}</Button>
                  </form>
                  {own.length ? <ConversationList caseId={caseId} items={own} /> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {others.length ? (
        <section className="rounded-lg border border-border bg-surface p-6">
          <h2 className="text-label text-ink">{t.others}</h2>
          <ul className="mt-2">
            {others.map((cv) => (
              <ConversationLink key={cv.id} caseId={caseId} cv={cv} showAssistant />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
