import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { MailSettings } from "./MailSettings";
export default async function MailPage() {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) redirect("/dashboard");
  return <MailSettings />;
}
