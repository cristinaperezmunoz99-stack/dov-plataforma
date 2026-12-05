import "server-only";
import { isTesterEmail } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Asistentes en prueba (audience = 'admins'): solo los ven y usan las cuentas de ADMIN_EMAILS y TESTER_EMAILS.
 * Este filtro es de interfaz; el control que impide usarlos está en startConversation y en /api/chat.
 */
export function canUseAssistant(audience: string, email: string) {
  return audience === "all" || isTesterEmail(email);
}

/** Solo datos públicos del asistente. Los prompts nunca salen de assistant_versions. */
export async function listActiveAssistants() {
  const user = await requireUser();
  const supabase = await createClient();
  let query = supabase
    .from("assistants")
    .select("id, slug, name, tagline, description, usage_tips, starters, save_targets, audience")
    .eq("active", true);
  if (!isTesterEmail(user.email)) query = query.eq("audience", "all");
  const { data, error } = await query.order("sort_order");
  if (error) {
    console.error("listActiveAssistants", error.code);
    throw new Error("No se pudieron cargar los asistentes");
  }
  return data;
}
