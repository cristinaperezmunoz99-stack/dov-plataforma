import { SignupForm } from "@/modules/auth/components/auth-forms";

export default async function SignupPage({ searchParams }: PageProps<"/registro">) {
  const { codigo } = await searchParams;
  const invite = typeof codigo === "string" && /^[A-Za-z0-9]{8,16}$/.test(codigo) ? codigo.toUpperCase() : "";
  return <SignupForm invite={invite} />;
}
