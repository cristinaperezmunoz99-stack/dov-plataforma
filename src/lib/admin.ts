import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";

/** Administración: emails en ADMIN_EMAILS (separados por comas). */
export function isAdminEmail(email: string) {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

/** Para páginas y acciones de administración. A quien no lo es le responde como si no existiera. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdminEmail(user.email)) notFound();
  return user;
}
