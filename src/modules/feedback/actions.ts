"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { es } from "@/lib/i18n/es";
import { privacyBlockMessage } from "@/lib/privacy/pii-check";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  messageId: z.string().uuid(),
  rating: z.enum(["up", "down"]),
  comment: z.string().trim().max(1000).optional(),
});

export type FeedbackResult = { ok: boolean; error?: string };

/** Guarda o actualiza la valoración del usuario sobre una respuesta del asistente (RLS). */
export async function saveFeedback(input: { messageId: string; rating: "up" | "down"; comment?: string }): Promise<FeedbackResult> {
  await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: es.common.genericError };
  const comment = parsed.data.comment || null;
  if (comment) {
    const blocked = privacyBlockMessage(comment);
    if (blocked) return { ok: false, error: blocked };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("message_feedback")
    .insert({ message_id: parsed.data.messageId, rating: parsed.data.rating, comment });
  if (error?.code === "23505") {
    const { error: updateError } = await supabase
      .from("message_feedback")
      .update({ rating: parsed.data.rating, comment })
      .eq("message_id", parsed.data.messageId);
    if (updateError) {
      console.error("feedback update", updateError.code);
      return { ok: false, error: es.common.genericError };
    }
    return { ok: true };
  }
  if (error) {
    console.error("feedback insert", error.code);
    return { ok: false, error: es.common.genericError };
  }
  return { ok: true };
}
