import type { Locator, Page } from "@playwright/test";
import { test, expect, testUser } from "./fixtures";

// Read the painted edge, so a rectangular background or imperceptible waves fail.
async function paintedOutline(page: Page, navigation: Locator) {
  const screenshot = await navigation.screenshot({ animations: "disabled" });
  return page.evaluate(async encoded => {
    const image = new Image();
    image.src = `data:image/png;base64,${encoded}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    return [0.1, 0.18, 0.3, 0.42, 0.55, 0.68, 0.81, 0.93].map(ratio => {
      const y = Math.floor(image.height * ratio);
      for (let x = image.width - 1; x >= 0; x--) {
        const offset = (y * image.width + x) * 4;
        if (Math.abs(data[offset] - 26) <= 2 && Math.abs(data[offset + 1] - 95) <= 2 && Math.abs(data[offset + 2] - 84) <= 2) return x;
      }
      return -1;
    });
  }, screenshot.toString("base64"));
}

const viewports = [
  { width: 280, height: 568 }, { width: 320, height: 568 },
  { width: 390, height: 844 }, { width: 600, height: 960 },
  { width: 767, height: 700 }, { width: 768, height: 1024 },
  { width: 769, height: 390 }, { width: 844, height: 390 },
  { width: 1024, height: 768 }, { width: 1366, height: 768 },
  { width: 1920, height: 1080 }, { width: 2560, height: 1440 },
];

test.describe("sidebar", () => {
  test.skip(({ browserName }) => browserName === "webkit" && process.env.HYPERION_TEST_WEBKIT !== "1", "WebKit requires platform libraries; opt in with HYPERION_TEST_WEBKIT=1.");

  for (const language of ["en", "hu"]) {
    test(`curved edge and controls fit viewport sizes in ${language}`, async ({ page, browserName }, testInfo) => {
      test.setTimeout(120_000);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.route("**/api/auth/me", route => route.fulfill({ json: { ...testUser, language } }));
      const sizes = browserName === "chromium" ? viewports : viewports.filter(({ width }) => [320, 768, 844, 1366].includes(width));
      for (const viewport of sizes) {
        await test.step(`${viewport.width}x${viewport.height}`, async () => {
          await page.setViewportSize(viewport);
          await page.mouse.move(viewport.width - 1, 0);
          await page.goto("/dashboard");
          await expect(page.locator(".layout-content header h1")).toBeVisible();
          await expect(page.locator("body")).not.toHaveAttribute("data-loading-screen");
          const navigation = page.locator("#main-navigation");
          if (viewport.width < 768) {
            await expect(navigation).toBeHidden();
            await page.locator(".sidenav-mobile-toggle").click();
          } else {
            await expect.poll(async () => (await navigation.boundingBox())!.width).toBe(96);
            const collapsed = await paintedOutline(page, navigation);
            expect(Math.max(...collapsed) - Math.min(...collapsed)).toBeGreaterThanOrEqual(7);
            await navigation.hover({ position: { x: 32, y: 80 } });
          }
          await expect.poll(async () => (await navigation.boundingBox())!.width).toBe(Math.min(288, viewport.width - 32));
          const outline = await paintedOutline(page, navigation);
          expect(Math.min(...outline)).toBeGreaterThan(0);
          expect(Math.max(...outline) - Math.min(...outline)).toBeGreaterThanOrEqual(12);

          for (const link of await navigation.locator("nav a").all()) {
            await link.scrollIntoViewIfNeeded();
            await expect(link).toBeInViewport();
            const clipped = await link.evaluate(element => {
              const text = element.querySelector("span")!.getBoundingClientRect();
              const control = element.getBoundingClientRect();
              return text.right > control.right - 11 || control.width < 44 || control.height < 44;
            });
            expect(clipped, "Navigation label and touch target fit the control").toBe(false);
          }
          const settings = navigation.locator("a[href='/settings']");
          await settings.scrollIntoViewIfNeeded();
          await expect(settings).toBeInViewport();
          expect(await paintedOutline(page, navigation), "Scrolling keeps the curved surface in place").toEqual(outline);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
          if ([320, 844, 1366].includes(viewport.width)) {
            await page.screenshot({ path: testInfo.outputPath(`sidebar-${viewport.width}.png`) });
          }
          if (viewport.width < 768) {
            await page.keyboard.press("Escape");
            await expect(navigation).toBeHidden();
            await expect(page.locator(".sidenav-mobile-toggle")).toBeFocused();
            await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
          }
        });
      }
    });
  }

  test("mobile dismissal, rotation, and keyboard expansion remain usable", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible();
    await expect(page.locator("body")).not.toHaveAttribute("data-loading-screen");
    const toggle = page.locator(".sidenav-mobile-toggle");
    const navigation = page.locator("#main-navigation");
    await toggle.click();
    const close = navigation.getByRole("button", { name: "Close menu", exact: true });
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(navigation.locator("a[href='/settings']")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await navigation.locator("a[href='/upload']").click();
    await expect(page).toHaveURL("/upload");
    await expect(navigation).toBeHidden();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await toggle.click();
    await page.locator("button.fixed.inset-0").click({ position: { x: 312, y: 280 } });
    await expect(navigation).toBeHidden();
    await toggle.click();
    await page.mouse.move(319, 0);
    await page.setViewportSize({ width: 768, height: 390 });
    await expect(toggle).toBeHidden();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await navigation.locator("nav a").first().focus();
    await expect.poll(async () => (await navigation.boundingBox())!.width).toBe(288);
    await navigation.locator("a[href='/settings']").focus();
    await expect(navigation.locator("a[href='/settings']")).toBeInViewport();
  });
});
