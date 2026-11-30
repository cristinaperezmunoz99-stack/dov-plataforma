"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { es } from "@/lib/i18n/es";
import { createAdminClient } from "@/lib/supabase/admin";

// Sin caracteres que se confunden al dictarlos o copiarlos (0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newCode() {
  return Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

const schema = z.object({
  note: z.string().trim().max(200).optional(),
  maxUses: z.coerce.number().int().min(1).max(1000),
  trialDays: z.coerce.number().int().min(1).max(90),
});

export type CreateInvitationState = { error?: string; code?: string };

export async function createInvitation(_prev: CreateInvitationState, formData: FormData): Promise<CreateInvitationState> {
  await requireAdmin();
  const parsed = schema.safeParse({
    note: formData.get("note") || undefined,
    maxUses: formData.get("maxUses"),
    trialDays: formData.get("trialDays"),
  });
  if (!parsed.success) return { error: es.admin.invalid };

  const admin = createAdminClient();
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newCode();
    const { error } = await admin.from("invitations").insert({
      code,
      note: parsed.data.note ?? null,
      max_uses: parsed.data.maxUses,
      trial_days: parsed.data.trialDays,
    });
    if (!error) {
      revalidatePath("/admin");
      return { code };
    }
    if (error.code !== "23505") {
      console.error("create invitation", error.code);
      return { error: es.common.genericError };
    }
  }
  return { error: es.common.genericError };
}
