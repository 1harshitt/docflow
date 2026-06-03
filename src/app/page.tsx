import { redirect } from "next/navigation";

import { currentUser } from "@/lib/session";

// Entry point: send signed-in users to their dashboard, everyone else to login.
export default async function Home() {
  const user = await currentUser();
  redirect(user ? "/dashboard" : "/login");
}
