import { test, expect } from "./fixtures";

for (const height of [900, 720, 600, 480]) {
  test(`sidebar keeps controls usable without horizontal scrollbars at ${height}px height`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/dashboard");
    await expect(page.getByText("System overview and key metrics")).toBeVisible();
    await page.mouse.move(1000, 100);
    const sidebar = page.locator("#main-navigation");
    const navigation = sidebar.getByRole("navigation");
    await expect(sidebar).toHaveCSS("width", "80px");

    const assertNoHorizontalScrollbar = async () => {
      const overflow = await navigation.evaluate((element) => ({
        mode: getComputedStyle(element).overflowX,
        excess: element.scrollWidth - element.clientWidth,
      }));
      expect(["auto", "scroll"].includes(overflow.mode) && overflow.excess > 1).toBe(false);
      const gutter = await navigation.evaluate((element) => {
        const style = getComputedStyle(element);
        return element.getBoundingClientRect().height - element.clientHeight
          - parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
      });
      expect(gutter).toBeLessThanOrEqual(1);
    };

    await assertNoHorizontalScrollbar();
    for (const link of await navigation.getByRole("link").all()) {
      await link.scrollIntoViewIfNeeded();
      const hit = await link.locator("svg").evaluate((icon) => {
        const rect = icon.getBoundingClientRect();
        return icon.closest("a")!.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      });
      expect(hit).toBe(true);
    }
    const logout = sidebar.getByRole("button", { name: "Logout", exact: true });
    await logout.scrollIntoViewIfNeeded();
    const logoutBounds = (await logout.boundingBox())!;
    expect(logoutBounds.y + logoutBounds.height).toBeLessThanOrEqual(height);
    await sidebar.screenshot({ path: testInfo.outputPath(`collapsed-${height}.png`) });

    await sidebar.hover();
    await expect(sidebar).toHaveCSS("width", "288px");
    await assertNoHorizontalScrollbar();
    await expect(navigation.getByRole("link", { name: "Vault", exact: true })).toBeVisible();
    await sidebar.screenshot({ path: testInfo.outputPath(`expanded-${height}.png`) });
  });
}

test("keyboard expansion reveals navigation labels and settings", async ({ page }) => {
  await page.goto("/dashboard");
  const sidebar = page.locator("#main-navigation");
  const vault = sidebar.getByRole("link", { name: "Vault", exact: true });
  await vault.focus();
  await expect(sidebar).toHaveCSS("width", "288px");
  await expect(vault.locator("span")).toHaveCSS("opacity", "1");
  await expect(sidebar.getByRole("link", { name: "Go to Settings" })).toBeVisible();
  await vault.press("Enter");
  await expect(page).toHaveURL("/vault");
});
