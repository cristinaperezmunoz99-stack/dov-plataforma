import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const bodySchema = z.object({ messageId: z.string().uuid() });

/**
 * Pide detener una respuesta en curso. Solo deja la marca (RLS: a nombre del propio usuario);
 * el servidor que genera la respuesta la ve, corta y guarda lo escrito hasta ese momento.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) return new NextResponse(null, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const { error } = await supabase.from("generation_stops").insert({ message_id: parsed.data.messageId });
  // 23505: ya se había pedido. No es un error para el usuario.
  if (error && error.code !== "23505") {
    console.error("chat stop", error.code);
    return new NextResponse(null, { status: 500 });
  }
  return new NextResponse(null, { status: 204 });
}
