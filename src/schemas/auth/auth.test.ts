import { expect, it } from "vitest";
import { createSignupSchema } from "./auth";

const schema = createSignupSchema((key) => key);
const account = { email: "test@example.test", full_name: "Test User", password: "Password123!" };

it("trims email and name while preserving password whitespace", () => {
  expect(schema.parse({ email: " test@example.test ", full_name: " Test User ", password: " password " }))
    .toEqual({ ...account, password: " password " });
  expect(schema.safeParse({ ...account, full_name: "   " }).success).toBe(false);
});

it("enforces bcrypt's UTF-8 byte limit before submitting", () => {
  for (const password of ["x".repeat(72), "é".repeat(36)]) {
    expect(schema.safeParse({ ...account, password }).success).toBe(true);
  }
  for (const password of ["x".repeat(73), "é".repeat(37)]) {
    expect(schema.safeParse({ ...account, password }).success).toBe(false);
  }
});
