import { test, expect } from "./fixtures";
import { MapPage } from "./pages/MapPage";

const positions = [
  [47.49, 19.025], [47.49, 19.055],
  [47.495, 19.055], [47.495, 19.025],
  [47.5, 19.025], [47.5, 19.055],
  [47.505, 19.055], [47.505, 19.025],
];

for (const mobile of [false, true]) {
  test.describe(mobile ? "mobile video routes" : "desktop video routes", () => {
    test.use({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: mobile,
    });

    test("reveals video routes before image clusters and centers lines on every marker", async ({ page }, testInfo) => {
      await page.addInitScript(() => {
        localStorage.setItem("hyperion.map.viewport", JSON.stringify({
          lat: 47.4979, lng: 19.0402, zoom: 8,
        }));
      });
      await page.route("**/api/map?*", (route) => route.fulfill({
        json: {
          items: [0, 1].map((index) => ({
            id: `image-${index}`, status: "READY", filename: `image-${index}.jpg`,
            lat: 47.4979 + index * 0.00004, lng: 19.0402,
            has_trash: true, confidence: 95, detections: [],
          })),
          video_detections: {
            "survey-video": positions.map(([lat, lng], index) => ({
              id: `frame-${index}`, media_id: "survey-video", status: "READY",
              filename: "drone-survey.mp4", lat, lng, altitude: 90,
              image_url: "/avatar.png", label: "Plastic", confidence: 0.95,
              bbox: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 },
              timestamp_in_video: index * 100,
            })).reverse(),
          },
          total: 10,
        },
      }));

      const map = new MapPage(page);
      await map.goto();
      const clusters = page.locator(".leaflet-marker-pane .custom-cluster");
      const pins = page.locator(".leaflet-marker-pane .custom-pin");
      const paths = map.mapOverlayPane.locator("path.leaflet-interactive");
      await expect(clusters).toHaveCount(2);
      await expect(clusters.filter({ hasText: "8" })).toBeVisible();
      await expect(pins).toHaveCount(0);
      await expect(paths).toHaveCount(0);

      for (let zoom = 9; zoom <= 13; zoom += 1) {
        await map.mapContainer.press("+");
        await expect.poll(() => page.evaluate(() =>
          JSON.parse(localStorage.getItem("hyperion.map.viewport")!).zoom,
        )).toBe(zoom);
      }

      await expect(pins).toHaveCount(8);
      await expect(clusters).toHaveCount(1);
      await expect(clusters).toHaveText("2");
      await expect(paths).toHaveCount(1);
      await expect(pins.locator(".animate-ping")).toHaveCount(0);

      // Measure real SVG vertices against the visible marker centers in screen pixels.
      await expect.poll(() => page.evaluate(() => {
        const path = document.querySelector<SVGPathElement>(".leaflet-overlay-pane path.leaflet-interactive")!;
        const matrix = path.getScreenCTM()!;
        const centers = [...document.querySelectorAll(".custom-pin > div > div:last-child")].map((marker) => {
          const box = marker.getBoundingClientRect();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        });
        const vertices = [...path.getAttribute("d")!.matchAll(/[ML](-?[\d.]+)[ ,](-?[\d.]+)/g)];
        if (vertices.length !== 8 || centers.length !== 8) return Infinity;
        return Math.max(...vertices.map(([, x, y]) => {
          const point = new DOMPoint(Number(x), Number(y)).matrixTransform(matrix);
          return Math.min(...centers.map((center) => Math.hypot(point.x - center.x, point.y - center.y)));
        }));
      })).toBeLessThan(1);
      await page.screenshot({ path: testInfo.outputPath("video-survey-route.png") });

      await map.mapContainer.press("-");
      await expect(paths).toHaveCount(0);
      await expect.poll(() => pins.count()).toBeLessThan(8);
    });
  });
}
