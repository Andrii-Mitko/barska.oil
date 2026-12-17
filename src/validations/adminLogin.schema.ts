import { z } from "zod";

export const adminLoginSchema = z.object({
  login: z.string().max(200),
  password: z.string().max(200),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
