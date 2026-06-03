import { redirect } from "next/navigation";

import { auth } from "@/auth";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

/** Returns the signed-in user, or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
  };
}

/** For server components: redirect to /login when unauthenticated. */
export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
