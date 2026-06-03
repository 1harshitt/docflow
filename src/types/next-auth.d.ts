import type { DefaultSession } from "next-auth";

// Expose the user id on the session/JWT so server code can authorize by id.
declare module "next-auth" {
  interface Session {
    user: { id: string } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
  }
}
