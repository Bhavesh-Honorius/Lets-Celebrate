import { redirect } from "next/navigation";
import { auth } from "../../../../auth";
import CelebrationSetup from "@/features/celebrations/CelebrationSetup";

export default async function CelebrationSettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <CelebrationSetup defaultHostName={session.user.name ?? "Host"} />;
}
