import { z } from "zod";

// Shared by the forms (client-side hints) and the Server Actions (the real check).

export const idSchema = z.string().min(1).max(64);

export const playlistDetailsSchema = z.object({
  name: z.string().trim().min(1, "Give your playlist a name.").max(80, "Keep the name under 80 characters."),
  description: z
    .string()
    .trim()
    .max(300, "Keep the description under 300 characters.")
    .optional()
    .transform((value) => (value ? value : null)),
});

export type FormState = {
  ok?: boolean;
  /** A message for the whole form. */
  error?: string;
  fieldErrors?: Partial<Record<"name" | "description", string[]>>;
};

/** The message Server Actions return when nobody is signed in. Clients send the user to /login on it. */
export const SIGN_IN_REQUIRED = "Sign in to do that.";
