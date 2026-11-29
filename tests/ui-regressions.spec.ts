import { test, expect } from "./fixtures";
import { images, mockPopulatedScreens, expectContainedControls } from "./responsive-support";

test.use({ initialGallery: { images: [images[0]] } });

for (const language of ["en", "hu"]) {
  test(`stats title and refresh stay compact in ${language}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mockPopulatedScreens(page, language);
    await page.goto("/stats");
    const header = page.locator(".stats-page header");
    const refresh = header.locator(".stats-refresh");
    await expect(refresh).toBeEnabled();
    for (const width of [320, 390, 768, 1366, 2424]) {
      await page.setViewportSize({ width, height: 900 });
      const title = (await header.locator("h1").boundingBox())!;
      const button = (await refresh.boundingBox())!;
      expect(title.width).toBeGreaterThan(60);
      expect(title.height).toBeLessThan(90);
      expect(title.x + title.width).toBeLessThanOrEqual(button.x - 8);
      expect(button.width).toBeLessThan(220);
      expect((await header.boundingBox())!.height).toBeLessThan(260);
      await expectContainedControls(page);
      if ([320, 1366].includes(width)) await header.screenshot({ path: testInfo.outputPath(`stats-header-${width}.png`) });
    }
  });

  test(`lab hides secondary actions and keeps selection stable in ${language}`, async ({ page }, testInfo) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mockPopulatedScreens(page, language);
    for (const width of [320, 390, 768, 844, 1366]) {
      const height = width === 844 ? 390 : 900;
      await page.setViewportSize({ width, height });
      await page.goto("/lab/responsive-0");
      const canvas = page.locator(".konvajs-content canvas").first();
      await expect(canvas).toBeVisible();
      const actions = page.locator(".lab-actions").first();
      await expect(actions.getByRole("button")).toHaveCount(3);
      await expect(page.locator("#mark-all-clean-btn")).toHaveCount(0);
      await expect(page.locator("#reset-detections-btn")).toHaveCount(0);
      const toggle = page.locator(".detection-visibility-toggler").first();
      const before = (await toggle.boundingBox())!;
      const image = (await canvas.boundingBox())!;
      await canvas.click({ position: { x: image.width * 0.25, y: image.height * 0.25 } });
      await expect(toggle).toHaveAttribute("data-selected", "true");
      await expect(toggle).toHaveCSS("box-shadow", "none");
      const after = (await toggle.boundingBox())!;
      expect(after.width).toBe(before.width);
      expect(after.height).toBe(before.height);
      await actions.scrollIntoViewIfNeeded();
      await actions.screenshot({ path: testInfo.outputPath(`lab-actions-${width}.png`) });
      const more = actions.locator("button[aria-expanded]");
      await more.click();
      await expect(page.locator("#delete-selected-detection-btn")).toBeVisible();
      await expect(page.locator("#mark-all-clean-btn")).toBeVisible();
      const panel = actions.getByRole("group");
      const panelBounds = (await panel.boundingBox())!;
      expect(panelBounds.x).toBeGreaterThanOrEqual(0);
      expect(panelBounds.x + panelBounds.width).toBeLessThanOrEqual(width);
      expect(panelBounds.y).toBeGreaterThanOrEqual(0);
      expect(panelBounds.y + panelBounds.height).toBeLessThanOrEqual(height);
      await page.screenshot({ path: testInfo.outputPath(`lab-menu-${width}.png`) });
      await page.keyboard.press("Escape");
      await expect(more).toBeFocused();
      await expect(page.locator("#mark-all-clean-btn")).toHaveCount(0);
      const location = page.locator(".lab-actions").last();
      await expect(location.getByRole("button")).toHaveCount(2);
      await location.locator("button[aria-expanded]").click();
      await expect(page.locator("#reset-minimap-location-btn")).toBeVisible();
      await page.keyboard.press("Escape");
      await expectContainedControls(page);
    }
  });

  test(`vault controls stay readable and specs close stays clickable in ${language}`, async ({ page }, testInfo) => {
    await mockPopulatedScreens(page, language);
    for (const width of [320, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/vault");
      const filters = page.locator(".vault-filter-grid");
      await expect(filters).toBeVisible();
      await expect(filters).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await filters.screenshot({ path: testInfo.outputPath(`readable-filters-${width}.png`) });
      const card = page.locator("[data-id='responsive-0']");
      await card.getByRole("button", { name: /Technical Specs|Technikai/ }).click();
      const close = card.getByRole("button", { name: /^(Close|Bezárás)$/ });
      await expect(close).toBeVisible();
      await close.hover();
      await expect(close).toHaveCSS("rotate", "none");
      await expect(close).toHaveCSS("color", "rgb(255, 255, 255)");
      const hit = await close.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
      });
      expect(hit).toBe(true);
      await close.focus();
      await expect(close).toBeFocused();
      await card.screenshot({ path: testInfo.outputPath(`specs-close-${width}.png`) });
      await close.click();
      await expect(close).toHaveCount(0);
      await expectContainedControls(page);
    }
  });
}
