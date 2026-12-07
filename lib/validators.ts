
import { z } from "zod";

export const enquirySchema = z.object({
  // NAME: letters, spaces, apostrophes and hyphens only
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(120, "Name is too long.")
    .regex(
      /^[A-Za-zÀ-ÿ]+(?:[ '-][A-Za-zÀ-ÿ]+)*$/,
      "Name can contain letters, spaces, apostrophes and hyphens only."
    ),

  // PHONE: country calling code + phone digits
  phone: z
    .string()
    .trim()
    .min(8, "Please enter a valid phone number.")
    .max(20, "Phone number is too long.")
    .regex(
      /^\+\d{1,3}\s\d{7,15}$/,
      "Enter a valid country code and phone number."
    ),

  // EMAIL: valid email format
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address.")
    .regex(
      /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
      "Please enter a valid email address."
    ),

  // SUBJECT: optional, normal text and punctuation
  subject: z
    .string()
    .trim()
    .max(100, "Subject cannot exceed 100 characters.")
    .regex(
      /^[A-Za-z0-9 .,!?&'()/\-]*$/,
      "Subject contains invalid characters."
    )
    .optional()
    .default(""),

  // MESSAGE: optional, but if entered, at least 5 characters
  message: z
    .string()
    .trim()
    .max(1000, "Message cannot exceed 1000 characters.")
    .refine(
      (value) => value === "" || value.length >= 5,
      "Message must contain at least 5 characters."
    )
    .optional()
    .default(""),

  // HONEYPOT: spam protection
  website: z.string().max(200).optional().default(""),
});

export const orderSchema = z.object({
  customerName: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(160),
  address: z.string().trim().max(500).optional().default(""),
  items: z.array(
    z.object({
      name: z.string(),
      quantity: z.number().int().positive(),
      price: z.number().nonnegative(),
    })
  ).min(1),
  total: z.number().nonnegative(),
  website: z.string().max(200).optional().default(""),
});
