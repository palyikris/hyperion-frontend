import { test, expect, galleryItem } from "./fixtures";

for (const width of [1280, 375]) {
  test(`main pages render and stay within the viewport at ${width}px`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 812 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const footprint = { total_area_sqm: 120, total_detections: 10 };
    const fleet = { workers: [], fleet_reliability_score: 1, total_successes: 10, total_failures: 0 };
    const processing = { overall_avg_seconds: 2, by_worker: [] };
    const hotspot = { hotspot_count: 1, high_confidence_media_count: 1 };
    const summary = { trash_composition: [], environmental_footprint: footprint, ai_fleet_efficiency: fleet, temporal_trends: [], mean_time_to_process: processing, hotspot_density: hotspot, days_window: 7 };
    const stats: Record<string, unknown> = { summary, "environmental-footprint": footprint, "ai-fleet-efficiency": fleet, "mean-time-to-process": processing, "hotspot-density": hotspot, "temporal-trends": [], "trash-composition": [], "fun-facts": { facts: [] } };
    await page.route("**/api/stats/**", (route) => route.fulfill({ json: stats[new URL(route.request().url()).pathname.split("/").at(-1)!] }));
    await page.route("**/api/map?*", (route) => route.fulfill({ json: { items: [], video_detections: {}, total: 0 } }));
    await page.route("**/api/lab/image/visual-image", (route) => route.fulfill({ json: {
      ...galleryItem("image.jpg", "visual-image"), hf_path: "", lat: 47.5, lng: 19.05, altitude: 90, detections: [],
    } }));

    for (const [path, ready] of [
      ["/dashboard", "#main-navigation"], ["/map", ".leaflet-container"],
      ["/upload", 'input[type="file"]'], ["/vault", 'input[type="text"]'],
      ["/stats", "#chart-hotspot .recharts-wrapper"], ["/settings", "#full-name"],
      ["/lab/visual-image", "#latitude"],
    ]) {
      await page.goto(path);
      await expect(page.locator(ready).first()).toBeAttached();
      const content = page.locator(path === "/map" ? ".leaflet-container" : "main");
      await expect(content).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 1) {
        await testInfo.attach(`${path.replaceAll("/", "-")}-overflow`, {
          contentType: "application/json",
          body: JSON.stringify(await page.locator("main").evaluate((root) => Array.from(root.querySelectorAll("*"))
            .map((element) => ({ element, rect: element.getBoundingClientRect() }))
            .filter(({ element, rect }) => getComputedStyle(element).visibility === "visible" && rect.width > 0 && rect.right > innerWidth + 1)
            .slice(0, 20).map(({ element, rect }) => ({ tag: element.tagName, className: element.getAttribute("class"), x: rect.x, width: rect.width, text: element.textContent?.slice(0, 60) }))), null, 2),
        });
      }
      expect.soft(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(1);
      expect(errors, `${path} browser errors`).toEqual([]);
      await page.mouse.move(width - 1, 0);
      await page.screenshot({ path: testInfo.outputPath(`${path.replaceAll("/", "-")}-${width}.png`) });
    }
  });
}
