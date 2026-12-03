import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";

function emailList(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Administración: emails en ADMIN_EMAILS (separados por comas). */
export function isAdminEmail(email: string) {
  return emailList(process.env.ADMIN_EMAILS).includes(email.toLowerCase());
}

/** Pueden usar los asistentes en prueba sin ser administradores: emails en TESTER_EMAILS. */
export function isTesterEmail(email: string) {
  return isAdminEmail(email) || emailList(process.env.TESTER_EMAILS).includes(email.toLowerCase());
}

/** Para páginas y acciones de administración. A quien no lo es le responde como si no existiera. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdminEmail(user.email)) notFound();
  return user;
}
