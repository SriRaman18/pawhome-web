import { z } from "zod";
import { INDIAN_STATES } from "@/lib/api/types";

/**
 * Form rules for sign-in, registration and the profile.
 *
 * They mirror the backend's rules (backend/src/utils/commonSchemas.ts and the auth/user
 * validation files) so mistakes show up instantly, before a request is sent. The backend
 * still checks everything again: these rules are for convenience, not security.
 */

/**
 * Indian mobile number → "+91XXXXXXXXXX", or null. Same rule as the backend:
 * accepts "98765 43210", "+91 98765 43210", "09876543210"; 10 digits starting 6–9.
 */
export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "");
  const match = /^(?:\+91|91|0)?([6-9]\d{9})$/.exec(digits);
  return match ? `+91${match[1]}` : null;
}

/** "+919876543210" → "+91 98765 43210" for display. */
export function formatIndianPhone(e164: string): string {
  const match = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return match ? `+91 ${match[1]} ${match[2]}` : e164;
}

const phone = z
  .string()
  .trim()
  .min(1, "Enter your mobile number")
  .refine((value) => normalizeIndianPhone(value) !== null, "Enter a valid 10-digit Indian mobile number");

const newPassword = z
  .string()
  .min(1, "Enter a password")
  .min(8, "Password must be at least 8 characters")
  .max(64, "Password must be at most 64 characters")
  .regex(/[A-Za-z]/, "Password must contain at least one letter")
  .regex(/\d/, "Password must contain at least one digit")
  // bcrypt only uses the first 72 bytes; non-English characters can take several bytes each.
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Password is too long");

const fullName = z
  .string()
  .trim()
  .min(1, "Enter your full name")
  .min(2, "Full name must be at least 2 characters")
  .max(60, "Full name must be at most 60 characters")
  .regex(/^[\p{L} .'-]+$/u, "Use only letters, spaces, periods, apostrophes and hyphens");

const state = z.union([z.enum(INDIAN_STATES), z.literal("")]).refine((value) => value !== "", "Choose your state");

const city = z
  .string()
  .trim()
  .min(1, "Enter your city")
  .min(2, "City must be at least 2 characters")
  .max(60, "City must be at most 60 characters");

export const loginSchema = z.object({
  phone,
  // Only "not empty" here: the password rules apply when choosing a password.
  password: z.string().min(1, "Enter your password").max(64, "Password is too long"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName,
    phone,
    location: z.object({ state, city }),
    password: newPassword,
    confirmPassword: z.string().min(1, "Re-enter your password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords must match",
  });
export type RegisterValues = z.input<typeof registerSchema>;

export const BIO_MAX = 280;

export const profileSchema = z.object({
  fullName,
  location: z.object({ state, city }),
  bio: z.string().trim().max(BIO_MAX, `Bio must be at most ${BIO_MAX} characters`),
});
export type ProfileValues = z.input<typeof profileSchema>;

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(64),
    newPassword,
    confirmPassword: z.string().min(1, "Re-enter the new password"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords must match",
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "New password must be different from the current password",
  });
export type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;
