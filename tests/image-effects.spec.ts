import { fileURLToPath } from "node:url";
import { test, expect, galleryItem, testUser } from "./fixtures";

test.use({ initialGallery: { images: [galleryItem("effects.jpg")] } });
test.beforeEach(async ({ context }) => {
  await context.route("**/huggingface.co/**", (route) => route.fulfill({
    path: fileURLToPath(new URL("./fixtures/test1.jpg", import.meta.url)),
  }));
});

test("the effects switch persists and opens a static preview when disabled", async ({ page }, testInfo) => {
  await page.goto("/settings");
  const toggle = page.getByRole("switch", { name: "Image preview effects" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.focus();
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.goto("/vault");
  await page.locator('[data-id="effects.jpg"] img').first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAttribute("data-image-effects", "off");
  await expect(dialog.getByRole("status")).toHaveCount(0);
  await expect(dialog.getByRole("img")).toHaveCSS("object-fit", "contain");
  await expect(dialog.getByRole("button", { name: "ENABLE BIO-SPECTRAL" })).toHaveCount(0);
  expect(await dialog.evaluate((element) => element.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running").length)).toBe(0);
  await page.screenshot({ path: testInfo.outputPath("plain-image-preview.png") });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("preferences are scoped to the signed-in account", async ({ page }) => {
  let user = { ...testUser };
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: user }));
  await page.goto("/settings");
  const toggle = page.getByRole("switch", { name: "Image preview effects" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  user = { ...testUser, id: "second-user" };
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  user = { ...testUser };
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
});

test("switching effects updates an open preview in another tab and keeps dismissal working", async ({ page, context }) => {
  await page.goto("/settings");
  const preview = await context.newPage();
  await preview.goto("/vault");
  await preview.locator('[data-id="effects.jpg"] img').first().click();
  const dialog = preview.getByRole("dialog");
  await expect(dialog).toHaveAttribute("data-image-effects", "on");
  await page.getByRole("switch", { name: "Image preview effects" }).click();
  await expect(dialog).toHaveAttribute("data-image-effects", "off");
  await preview.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  await page.getByRole("switch", { name: "Image preview effects" }).click();
  await expect(dialog).toHaveAttribute("data-image-effects", "on");
  await expect(dialog.getByRole("button", { name: "ENABLE BIO-SPECTRAL" })).toBeVisible();
  await preview.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await preview.close();
});
