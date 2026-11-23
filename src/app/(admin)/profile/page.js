import { getSession } from "@/lib/auth";
import Workspace from "@/components/Workspace";

export const dynamic = "force-dynamic";

export default async function Profile() {
  const session = await getSession();
  return <Workspace userId={session.sub} isAdmin={session.role === "admin"} />;
}
