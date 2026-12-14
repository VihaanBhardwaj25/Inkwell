import { z } from "zod";

/** Indian mobile numbers, normalised to 10 digits (drops spaces, dashes and a +91 / 91 prefix). */
export const phoneSchema = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, "").replace(/^\+?91(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."));

/** One delivery-address rule for checkout and the address book. */
export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient's name.").max(80),
  phone: phoneSchema,
  addressLine1: z.string().trim().min(4, "Enter your house / flat and street.").max(120),
  addressLine2: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(2, "Enter your city.").max(60),
  state: z.string().trim().min(2, "Enter your state.").max(60),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code."),
});

export type AddressInput = z.input<typeof addressSchema>;

export function formatPhone(p: string) {
  return p.length === 10 ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p;
}
