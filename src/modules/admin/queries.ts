import "server-only";
import { es } from "@/lib/i18n/es";
import { createAdminClient } from "@/lib/supabase/admin";

/** Solo para el panel de administración, después de requireAdmin(). */
export async function listInvitations() {
  const { data, error } = await createAdminClient()
    .from("invitations")
    .select("id, code, note, max_uses, uses, trial_days, preview_access, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) console.error("admin invitations", error.code);
  return data ?? [];
}

/** Asistentes activos con su visibilidad, para publicarlos o devolverlos a prueba. */
export async function listAssistantsForAdmin() {
  const { data, error } = await createAdminClient()
    .from("assistants")
    .select("id, name, audience")
    .eq("active", true)
    .order("sort_order");
  if (error) console.error("admin assistants", error.code);
  return data ?? [];
}

export type FeedbackItem = {
  id: string;
  rating: "up" | "down";
  comment: string | null;
  created_at: string;
  assistant: string;
};

/** Valoraciones recientes con el asistente que respondió. No incluye el texto de las respuestas. */
export async function listFeedback(limit = 100) {
  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("message_feedback")
    .select("id, message_id, rating, comment, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) console.error("admin feedback", error.code);
  if (!rows?.length)
    return { items: [] as FeedbackItem[], byAssistant: [] as { assistant: string; up: number; down: number }[] };

  const { data: msgs } = await admin
    .from("messages")
    .select("id, conversation_id")
    .in(
      "id",
      rows.map((r) => r.message_id),
    );
  const convIds = [...new Set((msgs ?? []).map((m) => m.conversation_id))];
  const { data: convs } = convIds.length
    ? await admin.from("conversations").select("id, assistant_id").in("id", convIds)
    : { data: [] as { id: string; assistant_id: string }[] };
  const asstIds = [...new Set((convs ?? []).map((c) => c.assistant_id))];
  const { data: assts } = asstIds.length
    ? await admin.from("assistants").select("id, name").in("id", asstIds)
    : { data: [] as { id: string; name: string }[] };

  const convByMsg = new Map((msgs ?? []).map((m) => [m.id, m.conversation_id]));
  const asstByConv = new Map((convs ?? []).map((c) => [c.id, c.assistant_id]));
  const nameByAsst = new Map((assts ?? []).map((a) => [a.id, a.name]));

  const items: FeedbackItem[] = rows.map((r) => {
    const conv = convByMsg.get(r.message_id);
    const asst = conv ? asstByConv.get(conv) : undefined;
    return {
      id: r.id,
      rating: r.rating as "up" | "down",
      comment: r.comment,
      created_at: r.created_at,
      assistant: (asst && nameByAsst.get(asst)) || es.admin.unknownAssistant,
    };
  });

  const totals = new Map<string, { up: number; down: number }>();
  for (const i of items) {
    const t = totals.get(i.assistant) ?? { up: 0, down: 0 };
    t[i.rating] += 1;
    totals.set(i.assistant, t);
  }
  return { items, byAssistant: [...totals].map(([assistant, t]) => ({ assistant, ...t })) };
}
