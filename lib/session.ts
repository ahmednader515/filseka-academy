import "server-only";
import { getServerSession as readSession, type NextAuthOptions } from "next-auth";

/** Revoked sessions must be denied by API handlers as well as the client logout guard. */
export async function getServerSession(options: NextAuthOptions) {
  const session = await readSession(options);
  return session?.forceLogout ? null : session;
}
