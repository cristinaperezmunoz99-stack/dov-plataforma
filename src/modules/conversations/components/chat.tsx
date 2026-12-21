"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { es } from "@/lib/i18n/es";
import { STREAM_CUT_MARKER, STREAM_ERROR_MARKER } from "../stream";
import type { SaveTarget } from "@/modules/clinical-work/targets";
import { SaveActions } from "./save-actions";
import { FeedbackButtons, type FeedbackValue } from "@/modules/feedback/components/feedback-buttons";

type Message = { id: string; role: "user" | "assistant"; content: string };

const c = es.chat;

export function Chat({
  caseId,
  conversationId,
  assistantName,
  initialMessages,
  targets,
  usageTips = "",
  starters = [],
  disabled,
  usageNotice,
  feedback = {},
}: {
  caseId: string;
  conversationId: string;
  assistantName: string;
  initialMessages: Message[];
  targets: SaveTarget[];
  usageTips?: string;
  starters?: string[];
  disabled?: boolean;
  usageNotice?: string | null;
  feedback?: Record<string, FeedbackValue>;
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [stopping, setStopping] = useState(false);
  const liveIdRef = useRef<string | null>(null);
  const stopRequestedRef = useRef(false);
  const [error, setError] = useState<{ text: string; tone: "danger" | "warning" } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || pending) return;
    setError(null);
    setPending(true);
    stopRequestedRef.current = false;
    liveIdRef.current = null;

    const userMsg: Message = { id: `u-${Date.now()}`, role: "user", content: text };
    const replyId = `a-${Date.now()}`;
    setMessages((prev) => [...prev, userMsg, { id: replyId, role: "assistant", content: "" }]);
    setInput("");

    const removePlaceholders = (restoreInput: boolean) => {
      setMessages((prev) => prev.filter((m) => m.id !== replyId && (!restoreInput || m.id !== userMsg.id)));
      if (restoreInput) setInput(text);
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, message: text }),
      });

      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        removePlaceholders(true);
        const fallback = res.status === 401 ? c.errors.unauthorized : c.errors.generic;
        setError({
          text: res.status === 401 ? c.errors.unauthorized : (data?.error ?? fallback),
          tone: res.status === 402 || res.status === 422 || res.status === 429 ? "warning" : "danger",
        });
        return;
      }

      // Sustituye el id provisional por el definitivo para poder valorar la respuesta.
      let liveId = replyId;
      const realId = res.headers.get("X-Message-Id");
      if (realId) {
        liveId = realId;
        liveIdRef.current = realId;
        setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, id: realId } : m)));
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        const visible = full.replace(STREAM_ERROR_MARKER, "").replace(STREAM_CUT_MARKER, "");
        setMessages((prev) => prev.map((m) => (m.id === liveId ? { ...m, content: visible } : m)));
      }

      if (stopRequestedRef.current) {
        // El servidor guarda lo escrito con la misma nota al final.
        const visible = full.replace(STREAM_ERROR_MARKER, "").trimEnd();
        setMessages((prev) =>
          visible
            ? prev.map((m) => (m.id === liveId ? { ...m, content: `${visible}\n\n*${c.stopped}*` } : m))
            : prev.filter((m) => m.id !== liveId),
        );
        if (!visible) setError({ text: c.stopped, tone: "warning" });
      } else if (full.includes(STREAM_CUT_MARKER)) {
        // El servidor guarda lo escrito con la misma nota al final.
        const visible = full.replace(STREAM_CUT_MARKER, "").trimEnd();
        setMessages((prev) =>
          visible
            ? prev.map((m) => (m.id === liveId ? { ...m, content: `${visible}\n\n*${c.cutNote}*` } : m))
            : prev.filter((m) => m.id !== liveId),
        );
        if (!visible) setError({ text: c.errors.cutEmpty, tone: "warning" });
      } else if (full.includes(STREAM_ERROR_MARKER)) {
        const visible = full.replace(STREAM_ERROR_MARKER, "").trim();
        if (!visible) setMessages((prev) => prev.filter((m) => m.id !== liveId));
        setError({ text: visible ? c.errors.interrupted : c.errors.generic, tone: "danger" });
      } else if (!full.trim()) {
        // Sin texto y sin error: no se guardó nada; no dejar una burbuja vacía.
        setMessages((prev) => prev.filter((m) => m.id !== liveId));
        setError({ text: c.errors.generic, tone: "danger" });
      }
    } catch {
      setError({ text: c.errors.interrupted, tone: "danger" });
    } finally {
      setPending(false);
      setStopping(false);
      liveIdRef.current = null;
    }
  }

  /** Añade texto al cuadro del chat sin enviarlo ni pisar lo que ya estuviera escrito. */
  function moveToChat(text: string) {
    setInput((prev) => (prev.trim() ? `${prev.trimEnd()}\n${text}` : text));
    document.getElementById("chat-input")?.focus();
  }

  async function stop() {
    const id = liveIdRef.current;
    if (!id || stopping) return;
    setStopping(true);
    stopRequestedRef.current = true;
    const res = await fetch("/api/chat/stop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: id }),
    }).catch(() => null);
    if (!res?.ok) {
      stopRequestedRef.current = false;
      setStopping(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-64 flex-col gap-6">
        {messages.length === 0 ? (
          usageTips || starters.length ? (
            <div className="flex flex-col gap-4 rounded-lg bg-surface-sunken p-6">
              {usageTips ? (
                <div>
                  <p className="eyebrow text-primary">{c.tipsTitle}</p>
                  <div className="mt-1 text-body-sm">
                    <Markdown>{usageTips}</Markdown>
                  </div>
                </div>
              ) : null}
              {starters.length && !disabled ? (
                <div>
                  <p className="eyebrow text-primary">{c.startersTitle}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {starters.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setInput(st);
                          document.getElementById("chat-input")?.focus();
                        }}
                        className="rounded-full border-2 border-lavender bg-surface px-4 py-2 text-left text-body-sm text-ink hover:bg-primary-soft"
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-body-sm text-ink-muted">{c.empty}</p>
          )
        ) : (
          messages.map((m) => (
            <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={
                  m.role === "user"
                    ? "min-w-0 max-w-4/5 rounded-lg rounded-br-sm bg-lavender-soft px-5 py-4 text-ink"
                    : "w-full min-w-0 max-w-3xl rounded-lg rounded-tl-sm border border-border bg-surface px-6 py-5 text-ink"
                }
              >
                <p className={`mb-2 eyebrow ${m.role === "user" ? "text-primary-hover" : "text-primary"}`}>
                  {m.role === "user" ? c.you : assistantName}
                </p>
                {m.role === "assistant" ? (
                  m.content ? (
                    <>
                      <Markdown sheets live={pending && m.id === messages[messages.length - 1]?.id}>
                        {m.content}
                      </Markdown>
                      {!(pending && m.id === messages[messages.length - 1]?.id) ? (
                        <>
                          <SaveActions
                            caseId={caseId}
                            conversationId={conversationId}
                            content={m.content}
                            targets={targets}
                          />
                          {!m.id.startsWith("a-") ? (
                            <FeedbackButtons
                              messageId={m.id}
                              initial={feedback[m.id]}
                              onMoveToChat={disabled ? undefined : moveToChat}
                            />
                          ) : null}
                        </>
                      ) : null}
                    </>
                  ) : (
                    <p className="text-body text-ink-muted">…</p>
                  )
                ) : (
                  <p className="whitespace-pre-wrap text-body wrap-break-word">{m.content}</p>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {error ? <Alert tone={error.tone}>{error.text}</Alert> : null}
      {!error && usageNotice ? <Alert tone="warning">{usageNotice}</Alert> : null}

      {disabled ? null : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex flex-col gap-2"
        >
          <label htmlFor="chat-input" className="sr-only">
            {c.placeholder}
          </label>
          <textarea
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={3}
            maxLength={20000}
            placeholder={c.placeholder}
            disabled={pending}
            className="w-full rounded-lg border-2 border-border-strong bg-surface px-5 py-4 text-body text-ink placeholder:text-ink-muted"
          />
          <div className="flex items-center justify-between gap-4">
            <p className="text-caption text-ink-muted">{c.disclaimer}</p>
            {pending ? (
              <Button type="button" variant="secondary" onClick={() => void stop()} disabled={stopping}>
                {stopping ? c.stopping : c.stop}
              </Button>
            ) : (
              <Button type="submit" disabled={!input.trim()}>
                {c.send}
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
