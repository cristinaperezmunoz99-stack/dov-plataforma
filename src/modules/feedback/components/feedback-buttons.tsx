"use client";

import { useState, useTransition } from "react";
import { es } from "@/lib/i18n/es";
import { saveFeedback } from "../actions";

const t = es.feedback;

export type FeedbackValue = { rating: "up" | "down"; comment: string | null };

function Thumb({ down = false }: { down?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className={down ? "rotate-180" : undefined}>
      <path d="M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H19a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7" />
    </svg>
  );
}

export function FeedbackButtons({ messageId, initial }: { messageId: string; initial?: FeedbackValue }) {
  const [value, setValue] = useState<FeedbackValue | null>(initial ?? null);
  const [askComment, setAskComment] = useState(false);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function rate(rating: "up" | "down") {
    setNotice(null);
    startTransition(async () => {
      const res = await saveFeedback({ messageId, rating, comment: value?.rating === rating ? comment : "" });
      if (!res.ok) return setNotice(res.error ?? es.common.genericError);
      setValue({ rating, comment: value?.rating === rating ? comment : null });
      setAskComment(true);
    });
  }

  function sendComment() {
    if (!value) return;
    startTransition(async () => {
      const res = await saveFeedback({ messageId, rating: value.rating, comment });
      if (!res.ok) return setNotice(res.error ?? es.common.genericError);
      setValue({ ...value, comment });
      setAskComment(false);
      setNotice(t.thanks);
    });
  }

  const base = "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3 text-body-sm transition-colors disabled:opacity-60";
  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-caption text-ink-muted">{t.question}</span>
        <button
          type="button"
          disabled={pending}
          aria-pressed={value?.rating === "up"}
          onClick={() => rate("up")}
          className={`${base} ${value?.rating === "up" ? "border-success bg-success-soft text-success" : "border-border text-ink-muted hover:border-border-strong hover:text-ink"}`}
        >
          <Thumb />
          {t.up}
        </button>
        <button
          type="button"
          disabled={pending}
          aria-pressed={value?.rating === "down"}
          onClick={() => rate("down")}
          className={`${base} ${value?.rating === "down" ? "border-danger bg-danger-soft text-danger" : "border-border text-ink-muted hover:border-border-strong hover:text-ink"}`}
        >
          <Thumb down />
          {t.down}
        </button>
      </div>
      {askComment && value ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`fb-${messageId}`} className="text-caption text-ink-muted">
            {value.rating === "down" ? t.commentDown : t.commentUp}
          </label>
          <textarea
            id={`fb-${messageId}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder={t.placeholder}
            className="w-full rounded-md border-2 border-border-strong bg-surface px-4 py-3 text-body-sm text-ink placeholder:text-ink-muted"
          />
          <div className="flex gap-3">
            <button type="button" disabled={pending || !comment.trim()} onClick={sendComment} className="text-label font-semibold text-primary disabled:opacity-60">
              {t.send}
            </button>
            <button type="button" onClick={() => setAskComment(false)} className="text-label text-ink-muted hover:text-ink">
              {t.skip}
            </button>
          </div>
        </div>
      ) : null}
      {notice ? <p className="text-caption text-ink-muted">{notice}</p> : null}
    </div>
  );
}
