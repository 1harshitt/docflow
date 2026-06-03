import { z } from "zod";

// Every external input boundary (auth, API routes) parses through one of these.
// Defining them once keeps client and server in agreement.

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1, "Password is required"),
});

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    content: z.string().max(2_000_000).optional(), // ~2MB HTML guard
  })
  .refine((d) => d.title !== undefined || d.content !== undefined, {
    message: "Provide a title or content to update",
  });

export const shareSchema = z.object({
  email: z.email(),
  role: z.enum(["VIEWER", "EDITOR"]).default("VIEWER"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ShareInput = z.infer<typeof shareSchema>;
