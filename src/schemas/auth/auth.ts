import { z } from "zod";
export const createLoginSchema = (t: (key: string) => string) =>
  z.object({
    email: z
      .string()
      .trim()
      .email(t("auth.validation.invalidEmail"))
      .min(1, t("auth.validation.emailRequired")),
    password: z.string().min(8, t("auth.validation.passwordMinLength"))
      .refine((value) => new TextEncoder().encode(value).length <= 72, t("auth.validation.passwordMaxLength")),
  });

export const createSignupSchema = (t: (key: string) => string) =>
  createLoginSchema(t).extend({
    full_name: z.string().trim().min(1, t("auth.validation.fullNameRequired")),
  });
