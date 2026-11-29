import { test, expect, testUser } from "./fixtures";

type SidebarTransitionFrame = {
  width: number;
  height: number;
  rowHeightDeviation: number;
  mismatch: number;
  maxIconMovement: number;
  iconClipped: boolean;
};

for (const language of ["en", "hu"]) {
  test(`sidebar icons stay anchored and highlight keeps its height throughout transitions in ${language}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.route("**/api/auth/me", route => route.fulfill({ json: { ...testUser, language } }));
    await page.goto("/dashboard");
    await expect(page.locator(".layout-content header h1")).toBeVisible();
    await page.mouse.move(1000, 100);
    const sidebar = page.locator("#main-navigation");
    await expect(sidebar).toHaveCSS("width", "96px");
    const active = sidebar.locator("a[aria-current='page']");
    const initial = (await active.boundingBox())!;
    const initialIcons = await sidebar.locator(".sidenav-scroll svg, .sidenav-scroll img").evaluateAll(elements => elements
      .map(element => element.getBoundingClientRect())
      .filter(rect => rect.width > 0)
      .map(rect => ({ x: rect.x, y: rect.y })));
    const wave = (await sidebar.locator(".sidenav-wave").boundingBox())!;
    expect(Math.abs(initial.width - initial.height)).toBeLessThan(1);
    expect(Math.abs(initial.x + initial.width / 2 - (96 / 2 - wave.width / 4))).toBeLessThan(1);
    for (let cycle = 0; cycle < 3; cycle++) {
      for (const x of [48, 1000]) {
        const sampling = page.evaluate(initialIcons => new Promise<SidebarTransitionFrame[]>(resolve => {
          const frames: SidebarTransitionFrame[] = [];
          const sample = () => {
            const nav = document.querySelector<HTMLElement>("#main-navigation nav")!;
            const link = nav.querySelector<HTMLElement>("a[aria-current='page']")!;
            const rect = link.getBoundingClientRect();
            const icon = link.querySelector("svg")!.getBoundingClientRect();
            const style = getComputedStyle(nav);
            const available = nav.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            const rows = Array.from(nav.querySelectorAll("a"));
            const rowHeightDeviation = Math.max(...rows.map(row => Math.abs(row.getBoundingClientRect().height - 48)));
            const icons = Array.from(document.querySelectorAll("#main-navigation .sidenav-scroll svg, #main-navigation .sidenav-scroll img"))
              .map(element => element.getBoundingClientRect())
              .filter(bounds => bounds.width > 0);
            const maxIconMovement = icons.length === initialIcons.length
              ? Math.max(...icons.map((bounds, index) => Math.hypot(bounds.x - initialIcons[index].x, bounds.y - initialIcons[index].y)))
              : Infinity;
            frames.push({ width: rect.width, height: rect.height, rowHeightDeviation, mismatch: Math.abs(rect.width - available), maxIconMovement, iconClipped: icon.left < rect.left || icon.right > rect.right });
            if (frames.length < 30) requestAnimationFrame(sample); else resolve(frames);
          };
          requestAnimationFrame(sample);
        }), initialIcons);
        await page.mouse.move(x, initial.y + initial.height / 2);
        const frames = await sampling;
        expect(Math.min(...frames.map(frame => frame.width))).toBeGreaterThanOrEqual(47);
        expect(Math.max(...frames.map(frame => Math.abs(frame.height - initial.height)))).toBeLessThan(1);
        expect(Math.max(...frames.map(frame => frame.rowHeightDeviation))).toBeLessThan(1);
        expect(Math.max(...frames.map(frame => frame.mismatch))).toBeLessThan(1);
        expect(Math.max(...frames.map(frame => frame.maxIconMovement))).toBeLessThan(0.1);
        expect(frames.some(frame => frame.iconClipped)).toBe(false);
      }
    }
    await sidebar.screenshot({ path: testInfo.outputPath("stable-collapsed-highlight.png") });
  });
}

for (const height of [900, 720, 600, 480]) {
  test(`sidebar keeps controls usable without horizontal scrollbars at ${height}px height`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/dashboard");
    await expect(page.getByText("System overview and key metrics")).toBeVisible();
    await page.mouse.move(1000, 100);
    const sidebar = page.locator("#main-navigation");
    const navigation = sidebar.getByRole("navigation");
    await expect(sidebar).toHaveCSS("width", "96px");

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
