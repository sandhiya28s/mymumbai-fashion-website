import { z } from "zod";

export const enquirySchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(160),
  subject: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().max(5000).optional().default(""),
  website: z.string().max(200).optional().default(""),
});

export const orderSchema = z.object({
  customerName: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(160),
  address: z.string().trim().max(500).optional().default(""),
  items: z.array(z.object({ name: z.string(), quantity: z.number().int().positive(), price: z.number().nonnegative() })).min(1),
  total: z.number().nonnegative(),
  website: z.string().max(200).optional().default(""),
});
