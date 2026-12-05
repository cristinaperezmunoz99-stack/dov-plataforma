import { redirect } from "next/navigation";

/** Las conversaciones se muestran ahora dentro de Asistentes. Se conserva la ruta para enlaces antiguos. */
export default async function ConversationsPage({ params }: PageProps<"/casos/[caseId]/conversaciones">) {
  const { caseId } = await params;
  redirect(`/casos/${caseId}/asistentes`);
}
