import { test, expect } from "./fixtures";
import { MapPage } from "./pages/MapPage";
import type { MapItem } from "../src/types/map";

declare global {
  interface Window {
    gridWorkerResponses: number;
  }
}

const trash: MapItem = {
  id: "trash",
  filename: "trash.jpg",
  status: "READY",
  lat: 47.4979,
  lng: 19.0402,
  has_trash: true,
  confidence: 0.95,
  detections: [],
};
const clean: MapItem = {
  ...trash,
  id: "clean",
  filename: "clean.jpg",
  lng: 19.08,
  has_trash: false,
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/map?*", (route) => {
    const { searchParams } = new URL(route.request().url());
    const items = searchParams.get("has_trash") === "true" ? [trash] : [trash, clean];
    return route.fulfill({ json: { items, video_detections: {}, total: items.length } });
  });
});

test("displays markers and filters them to uploads with trash", async ({ page }) => {
  const mapPage = new MapPage(page);
  await mapPage.goto();
  await expect(mapPage.markers).toHaveCount(2);

  await mapPage.openFilters();
  await mapPage.filterForUploadsWithTrash();
  await expect(mapPage.markers).toHaveCount(1);
});

test("switches from markers to heatmap and analysis grid", async ({ page }) => {
  const mapPage = new MapPage(page);
  await mapPage.goto();
  await expect(mapPage.markers).toHaveCount(2);

  await mapPage.openFilters();
  await mapPage.setViewMode("Heatmap");
  await expect(mapPage.heatmapLayer).toBeVisible();

  await mapPage.setViewMode("Analysis Grid");
  await expect(mapPage.mapOverlayPane.locator("path.leaflet-interactive").first()).toBeVisible();
});

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`keeps the fullscreen grid and its popup visible while panning at ${viewport.width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      window.gridWorkerResponses = 0;
      const NativeWorker = window.Worker;
      window.Worker = class extends NativeWorker {
        constructor(url: string | URL, options?: WorkerOptions) {
          super(url, options);
          this.addEventListener("message", () => { window.gridWorkerResponses += 1; });
        }
      };
    });
    await page.route("**/api/map?*", route => route.fulfill({ json: {
      items: new URL(route.request().url()).searchParams.get("has_trash") === "true"
        ? Array.from({ length: 1100 }, (_, index) => ({
        ...trash, id: `trash-${index}`, confidence: 90,
        })) : [],
      video_detections: {}, total: 1100,
    } }));

    const map = new MapPage(page);
    await map.goto();
    await expect(map.mapContainer).toHaveJSProperty("clientWidth", viewport.width);
    expect(await map.mapContainer.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
    await map.openFilters();
    await map.setViewMode("Analysis Grid");
    await page.getByRole("button", { name: "Close filters", exact: true }).click();
    const cell = map.mapOverlayPane.locator("path.leaflet-interactive").first();
    await cell.click();
    await expect(map.popupContent).toBeVisible();
    await expect(map.popupContent).toContainText("1100");
    await expect(page.locator(".leaflet-popup-content-wrapper")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(page.locator(".leaflet-popup-content-wrapper")).toHaveCSS("border-radius", "16px");

    // Record actual layer removals: even a single empty render closes the popup.
    const removedCell = await cell.evaluateHandle(element => {
      const state = { removed: false };
      new MutationObserver(records => {
        if (!element.isConnected && records.some(record => [...record.removedNodes].includes(element))) state.removed = true;
      }).observe(element.parentElement!, { childList: true });
      return state;
    });
    for (const [dx, dy] of [[32, 0], [-32, 0], [0, 32]]) {
      await expect(page.locator(".leaflet-map-pane")).not.toHaveClass(/leaflet-pan-anim/);
      const responses = await page.evaluate(() => window.gridWorkerResponses);
      const start = { x: viewport.width * 0.75, y: viewport.height * 0.78 };
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x + dx, start.y + dy, { steps: 12 });
      await page.mouse.up();
      await expect.poll(() => page.evaluate(() => window.gridWorkerResponses)).toBeGreaterThan(responses);
      await expect(map.popupContent).toBeVisible();
      expect(await removedCell.evaluate(state => state.removed)).toBe(false);
    }

    if (viewport.width >= 768) {
      const sidebar = page.locator("#main-navigation");
      await sidebar.hover();
      await expect(sidebar).toHaveCSS("width", "288px");
      expect(await map.mapContainer.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
      await page.mouse.move(viewport.width - 10, viewport.height - 10);
      await expect(sidebar).toHaveCSS("width", "96px");
    }
    await page.screenshot({ path: testInfo.outputPath("fullscreen-grid-popup.png") });
  });
}
