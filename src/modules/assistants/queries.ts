import "server-only";
import { isTesterEmail } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Asistentes en prueba (audience = 'admins'): los ven y usan las cuentas de ADMIN_EMAILS y TESTER_EMAILS
 * y quien entró con una invitación que da acceso a ellos (mientras dure su prueba).
 * `supabase` debe ser el cliente con la identidad del usuario: la función mira auth.uid().
 */
export async function seesPreviewAssistants(email: string, supabase: ServerClient) {
  if (isTesterEmail(email)) return true;
  const { data, error } = await supabase.rpc("has_preview_access");
  if (error) console.error("has_preview_access", error.code);
  return data === true;
}

/** Control real de uso (startConversation y /api/chat); el filtro de la lista es solo de interfaz. */
export async function canUseAssistant(audience: string, email: string, supabase: ServerClient) {
  return audience === "all" || seesPreviewAssistants(email, supabase);
}

/** Solo datos públicos del asistente. Los prompts nunca salen de assistant_versions. */
export async function listActiveAssistants() {
  const user = await requireUser();
  const supabase = await createClient();
  let query = supabase
    .from("assistants")
    .select("id, slug, name, tagline, description, usage_tips, starters, save_targets, audience")
    .eq("active", true);
  if (!(await seesPreviewAssistants(user.email, supabase))) query = query.eq("audience", "all");
  const { data, error } = await query.order("sort_order");
  if (error) {
    console.error("listActiveAssistants", error.code);
    throw new Error("No se pudieron cargar los asistentes");
  }
  return data;
}
