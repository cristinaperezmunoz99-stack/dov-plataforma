"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { es } from "@/lib/i18n/es";
import { createInvitation, type CreateInvitationState } from "../actions";

const t = es.admin;

export function InvitationForm({ origin }: { origin: string }) {
  const [state, action, pending] = useActionState<CreateInvitationState, FormData>(createInvitation, {});
  const [copied, setCopied] = useState(false);
  const link = state.code ? `${origin}/registro?codigo=${state.code}` : "";

  return (
    <form action={action} className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6">
      <h2 className="font-serif text-title text-ink">{t.newInvitation}</h2>
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      {state.code ? (
        <div className="flex flex-col gap-2 rounded-md bg-success-soft p-4">
          <p className="text-body-sm text-success">{t.created}</p>
          <p className="font-brand text-title tracking-wide text-ink">{state.code}</p>
          <div className="flex flex-wrap items-center gap-3">
            <code className="break-all text-body-sm text-ink">{link}</code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(link).then(() => setCopied(true));
              }}
              className="text-label font-semibold text-primary"
            >
              {copied ? t.copied : t.copyLink}
            </button>
          </div>
        </div>
      ) : null}
      <Field label={t.note} name="note" maxLength={200} hint={t.noteHint} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.maxUses} name="maxUses" type="number" min={1} max={1000} defaultValue={1} required />
        <Field label={t.trialDays} name="trialDays" type="number" min={1} max={90} defaultValue={7} required />
      </div>
      <label className="flex items-start gap-3 text-body-sm text-ink">
        <input type="checkbox" name="previewAccess" className="mt-1 size-4 accent-primary" />
        <span>
          <span className="font-semibold">{t.previewAccess}</span>
          <span className="block text-ink-muted">{t.previewAccessHint}</span>
        </span>
      </label>
      <div>
        <Button type="submit" variant="dark" disabled={pending}>
          {pending ? t.creating : t.create}
        </Button>
      </div>
    </form>
  );
}
