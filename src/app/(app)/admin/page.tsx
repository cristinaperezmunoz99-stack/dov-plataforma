import { headers } from "next/headers";
import { requireAdmin } from "@/lib/admin";
import { es } from "@/lib/i18n/es";
import { formatDate } from "@/modules/cases/format";
import { InvitationForm } from "@/modules/admin/components/invitation-form";
import { setAssistantAudience } from "@/modules/admin/actions";
import { listAssistantsForAdmin, listFeedback, listInvitations } from "@/modules/admin/queries";
import { Button } from "@/components/ui/button";

const t = es.admin;

export default async function AdminPage() {
  await requireAdmin();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const [invitations, feedback, assistants] = await Promise.all([
    listInvitations(),
    listFeedback(),
    listAssistantsForAdmin(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10 md:px-12">
      <div className="flex flex-col gap-2">
        <span className="eyebrow text-primary">{t.eyebrow}</span>
        <h1 className="font-serif text-display text-ink">{t.title}</h1>
      </div>

      <InvitationForm origin={origin} />

      <section className="flex flex-col gap-3">
        <h2 className="eyebrow text-ink-muted">{t.invitations}</h2>
        {invitations.length === 0 ? (
          <p className="text-body-sm text-ink-muted">{t.noInvitations}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full text-body-sm">
              <thead>
                <tr className="text-left text-ink-muted">
                  <th className="px-4 py-3 font-semibold">{t.code}</th>
                  <th className="px-4 py-3 font-semibold">{t.note}</th>
                  <th className="px-4 py-3 font-semibold">{t.usesCol}</th>
                  <th className="px-4 py-3 font-semibold">{t.trialDays}</th>
                  <th className="px-4 py-3 font-semibold">{t.previewCol}</th>
                  <th className="px-4 py-3 font-semibold">{t.createdAt}</th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((i) => (
                  <tr key={i.id} className="border-t border-border">
                    <td className="px-4 py-3 font-semibold tracking-wide text-ink">{i.code}</td>
                    <td className="px-4 py-3 text-ink-muted">{i.note}</td>
                    <td className="px-4 py-3 text-ink">{t.usesValue(i.uses, i.max_uses)}</td>
                    <td className="px-4 py-3 text-ink">{i.trial_days}</td>
                    <td className="px-4 py-3 text-ink">{i.preview_access ? t.yes : t.no}</td>
                    <td className="px-4 py-3 text-ink-muted">{formatDate(i.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="eyebrow text-ink-muted">{t.assistants}</h2>
        <p className="text-body-sm text-ink-muted">{t.assistantsHint}</p>
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {assistants.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="text-body-sm text-ink">
                <span className="font-semibold">{a.name}</span>
                <span className="ml-2 text-ink-muted">{a.audience === "all" ? t.published : t.inPreview}</span>
              </span>
              <form action={setAssistantAudience}>
                <input type="hidden" name="assistantId" value={a.id} />
                <input type="hidden" name="audience" value={a.audience === "all" ? "admins" : "all"} />
                <Button type="submit" variant={a.audience === "all" ? "ghost" : "dark"}>
                  {a.audience === "all" ? t.unpublish : t.publish}
                </Button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="eyebrow text-ink-muted">{t.feedback}</h2>
        {feedback.byAssistant.length > 0 ? (
          <ul className="flex flex-wrap gap-3">
            {feedback.byAssistant.map((a) => (
              <li
                key={a.assistant}
                className="rounded-full border border-border bg-surface px-4 py-2 text-body-sm text-ink"
              >
                {a.assistant}: <span className="text-success">{t.upCount(a.up)}</span> ·{" "}
                <span className="text-danger">{t.downCount(a.down)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {feedback.items.length === 0 ? (
          <p className="text-body-sm text-ink-muted">{t.noFeedback}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
            {feedback.items.map((f) => (
              <li key={f.id} className="flex flex-col gap-1 px-5 py-4">
                <span className="flex flex-wrap items-center gap-3 text-caption text-ink-muted">
                  <span className={f.rating === "up" ? "font-semibold text-success" : "font-semibold text-danger"}>
                    {f.rating === "up" ? es.feedback.up : es.feedback.down}
                  </span>
                  <span>{f.assistant}</span>
                  <span>{formatDate(f.created_at)}</span>
                </span>
                {f.comment ? <p className="text-body-sm text-ink">{f.comment}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
