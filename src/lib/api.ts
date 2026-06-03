import { NextResponse } from "next/server";

import { currentUser, type SessionUser } from "@/lib/session";

export const json = (body: unknown, init?: ResponseInit) =>
  NextResponse.json(body, init);

export const unauthorized = () =>
  NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export const forbidden = () =>
  NextResponse.json({ error: "Forbidden" }, { status: 403 });

export const notFound = (resource = "Resource") =>
  NextResponse.json({ error: `${resource} not found` }, { status: 404 });

export const badRequest = (error: string, details?: unknown) =>
  NextResponse.json({ error, details }, { status: 400 });

/**
 * Resolve the API caller. Returns either the user or a ready-to-return 401
 * response, so handlers stay flat: `if ("response" in gate) return gate.response`.
 */
export async function getApiUser(): Promise<
  { user: SessionUser } | { response: NextResponse }
> {
  const user = await currentUser();
  if (!user) return { response: unauthorized() };
  return { user };
}
