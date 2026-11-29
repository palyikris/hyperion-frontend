import { test, expect, galleryItem } from "./fixtures";
import type { MediaResponse, MediaPatchRequest } from "../src/types/lab";
import type { Locator, Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

const fixtureImage = fileURLToPath(new URL("./fixtures/test1.jpg", import.meta.url));

async function mockLab(page: Page) {
  let media: MediaResponse = {
    ...galleryItem("forest.jpg", "ui-image"),
    lat: 47.5, lng: 19.05, altitude: 90,
    detections: [
      { id: "plastic", label: "Plastic", confidence: 0.95, bbox: { x: 0.1, y: 0.1, w: 0.3, h: 0.3 } },
      { id: "glass", label: "Glass", confidence: 0.45, bbox: { x: 0.5, y: 0.5, w: 0.2, h: 0.2 } },
    ],
  };
  await page.route("**/huggingface.co/**", (route) => route.fulfill({ path: fixtureImage }));
  await page.route("**/api/lab/image/ui-image", (route) => route.fulfill({ json: media }));
  await page.route("**/api/lab/ui-image/detections", (route) => {
    expect(route.request().method()).toBe("DELETE");
    media = { ...media, detections: [], has_trash: false };
    return route.fulfill({ status: 204 });
  });
  await page.route("**/api/lab/ui-image", (route) => {
    const patch = route.request().postDataJSON() as MediaPatchRequest;
    media = {
      ...media,
      ...patch,
      detections: patch.detections?.map((detection, index) => ({ ...detection, id: `saved-${index}`, confidence: 1 })) ?? media.detections,
    };
    return route.fulfill({ json: media });
  });
  await page.goto("/lab/ui-image");
  await expect(page.locator("#add-detection-btn")).toBeEnabled();
}

async function expectWithinViewport(page: Page, locator: Locator) {
  const bounds = await locator.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
}

test("lab slider and secondary action menu reset drafts and clean detections", async ({ page }, testInfo) => {
  await mockLab(page);
  const slider = page.getByRole("slider", { name: "Min confidence" });
  await slider.focus();
  await slider.press("End");
  await expect(slider).toHaveValue("100");
  await expect(page.getByText("0 / 2 detections")).toBeVisible();
  await slider.press("Home");
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("5");
  await expect(page.getByText("2 / 2 detections")).toBeVisible();
  const canvas = page.locator(".konvajs-content canvas").first();
  await expect(canvas).toBeVisible();
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: bounds.width * 0.2, y: bounds.height * 0.2 } });
  await page.locator(".lab-actions").first().getByRole("button", { name: "More actions" }).click();
  await page.locator("#delete-selected-detection-btn").click();
  await expect(page.getByText("1 / 1 detections")).toBeVisible();
  await page.locator(".lab-actions").first().getByRole("button", { name: "More actions" }).click();
  await page.locator("#reset-detections-btn").click();
  await expect(page.getByText("2 / 2 detections")).toBeVisible();
  await expect(page.locator("#save-detections-btn")).toBeDisabled();

  const cleanup = page.waitForRequest((request) => request.method() === "DELETE" && request.url().endsWith("/api/lab/ui-image/detections"));
  await page.locator(".lab-actions").first().getByRole("button", { name: "More actions" }).click();
  await page.getByRole("button", { name: "Mark all clean" }).click();
  await cleanup;
  await expect(page.getByText("0 / 0 detections")).toBeVisible();
  await expect(page.locator("#save-detections-btn")).toBeDisabled();
  await page.locator(".lab-actions").first().screenshot({ path: testInfo.outputPath("desktop-action-bar.png") });
});

test("mobile lab keeps controls and direct actions in the viewport", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockLab(page);
  const actions = page.locator(".lab-actions").first();
  await expectWithinViewport(page, actions);
  await expectWithinViewport(page, page.getByLabel("Latitude", { exact: true }));
  for (const button of await actions.getByRole("button").all()) {
    await expectWithinViewport(page, button);
  }
  await actions.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("mobile-lab.png") });
});

test("gallery icons are centered, keyboard reachable, and do not stretch the sort control", async ({ page }, testInfo) => {
  const image = { ...galleryItem("forest.jpg"), technical_metadata: { make: "DJI", model: "Mini" } };
  await page.route("**/api/vault?*", (route) => route.fulfill({ json: { image_items: [image], video_items: [], total: 1, page: 1, page_size: 20, total_pages: 1 } }));
  await page.route("**/huggingface.co/**", (route) => route.fulfill({ path: fixtureImage }));
  await page.goto("/vault");
  const card = page.locator('[data-id="forest.jpg"]');
  await card.hover();
  for (const name of ["Delete item", "Open image lab", "Technical Specs"]) {
    const button = card.getByRole("button", { name, exact: true });
    await expect(button).toBeVisible();
    const center = await button.evaluate((element) => {
      const buttonBox = element.getBoundingClientRect();
      const iconBox = element.querySelector("svg")!.getBoundingClientRect();
      return { sizeDiff: Math.abs(buttonBox.width - buttonBox.height), x: Math.abs(buttonBox.x + buttonBox.width / 2 - iconBox.x - iconBox.width / 2), y: Math.abs(buttonBox.y + buttonBox.height / 2 - iconBox.y - iconBox.height / 2) };
    });
    expect(center.sizeDiff).toBeLessThan(1);
    expect(center.x).toBeLessThan(1);
    expect(center.y).toBeLessThan(1);
  }
  const direction = page.getByRole("button", { name: "Reverse sort direction" });
  expect((await direction.boundingBox())!.width).toBeLessThanOrEqual(56);
  await page.mouse.move(0, 0);
  await card.getByRole("button", { name: "Delete item" }).focus();
  await expect(card.locator(".gallery-card-action").first()).toHaveCSS("opacity", "1");
  await page.screenshot({ path: testInfo.outputPath("desktop-vault.png") });
  await page.setViewportSize({ width: 375, height: 812 });
  await expectWithinViewport(page, page.getByLabel("Items Per Page"));
  await expectWithinViewport(page, page.getByLabel("Search", { exact: true }));
  await page.getByRole("button", { name: "Reset filters", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("mobile-vault.png") });
});

test("map uses the same themed, labeled, keyboard-controlled slider", async ({ page }, testInfo) => {
  await page.route("**/api/map?*", (route) => route.fulfill({ json: { items: [], video_detections: {}, total: 0 } }));
  await page.goto("/map");
  await page.locator("#show-filters-btn").click();
  const slider = page.getByRole("slider", { name: "Detection Quality" });
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("1");
  await expect(slider).toHaveAttribute("aria-valuetext", "1%");
  for (const width of [1280, 375, 320]) {
    await page.setViewportSize({ width, height: 812 });
    const panel = page.locator("#map-filters-panel");
    await expectWithinViewport(page, panel);
    for (const name of ["HAS TRASH", "CLEAN", "Clear status filter"]) {
      const button = page.getByRole("button", { name, exact: true });
      await expectWithinViewport(page, button);
      const buttonBox = (await button.boundingBox())!;
      const panelBox = (await panel.boundingBox())!;
      expect(buttonBox.x + buttonBox.width).toBeLessThanOrEqual(panelBox.x + panelBox.width);
    }
    const closeButton = panel.getByRole("button", { name: "Close filters", exact: true });
    const closeUncovered = await closeButton.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
    });
    expect(closeUncovered).toBe(true);
    await panel.screenshot({ path: testInfo.outputPath(`map-filters-${width}.png`) });
  }
});

test("temporal tooltip stays inside the chart and omits unavailable comparisons", async ({ page }, testInfo) => {
  const trends = [{ date: "2026-11-25", count: 0 }, { date: "2026-11-26", count: 3 }, { date: "2026-11-27", count: 7 }];
  const footprint = { total_area_sqm: 120, total_detections: 10 };
  const fleet = { workers: [], fleet_reliability_score: 1, total_successes: 10, total_failures: 0 };
  const processing = { overall_avg_seconds: 2, by_worker: [] };
  const hotspot = { hotspot_count: 1, high_confidence_media_count: 1 };
  const summary = { trash_composition: [], environmental_footprint: footprint, ai_fleet_efficiency: fleet, temporal_trends: trends, mean_time_to_process: processing, hotspot_density: hotspot, days_window: 7 };
  const responses: Record<string, unknown> = { summary, "environmental-footprint": footprint, "ai-fleet-efficiency": fleet, "mean-time-to-process": processing, "hotspot-density": hotspot, "temporal-trends": trends, "trash-composition": [], "fun-facts": { facts: [] } };
  await page.route("**/api/stats/**", (route) => {
    const key = new URL(route.request().url()).pathname.split("/").at(-1)!;
    return route.fulfill({ json: responses[key] ?? {} });
  });
  await page.goto("/stats");
  const chart = page.locator("#chart-temporal .recharts-wrapper");
  await page.locator("#chart-temporal").scrollIntoViewIfNeeded();
  const tooltip = chart.locator(".recharts-tooltip-wrapper");
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator("#chart-temporal").scrollIntoViewIfNeeded();
    const plot = chart.locator(".recharts-cartesian-grid");
    await expect(plot).toBeVisible();
    await plot.scrollIntoViewIfNeeded();
    for (const fraction of [0.02, 0.5, 0.98]) {
      const box = (await plot.boundingBox())!;
      await page.mouse.move(box.x + box.width * fraction, box.y + box.height / 2);
      await expect(tooltip).toBeVisible();
      await expect(tooltip).not.toContainText("N/A");
      await expect(tooltip).not.toContainText("undefined");
      const bounds = (await tooltip.boundingBox())!;
      const chartBounds = (await chart.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(chartBounds.x - 1);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(chartBounds.x + chartBounds.width + 1);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(chartBounds.y + chartBounds.height + 1);
      const tooltipUncovered = await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest("#chart-temporal")), { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 });
      expect(tooltipUncovered).toBe(true);
      if (fraction === 0.98) await expect(tooltip).toContainText("133.3%");
    }
    await chart.screenshot({ path: testInfo.outputPath(`temporal-${width}.png`) });
  }
});


test.describe("touch gallery controls", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 }, initialGallery: { images: [galleryItem("touch.jpg")] } });

  test("shows actions without hovering and hides unavailable technical info", async ({ page }, testInfo) => {
    await page.route("**/huggingface.co/**", (route) => route.fulfill({ path: fixtureImage }));
    await page.goto("/vault");
    const card = page.locator('[data-id="touch.jpg"]');
    await card.scrollIntoViewIfNeeded();
    const deleteButton = card.getByRole("button", { name: "Delete item" });
    await expect(deleteButton).toBeVisible();
    await expect(card.locator(".gallery-card-action").first()).toHaveCSS("opacity", "1");
    await expect(card.getByRole("button", { name: "Technical Specs" })).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath("touch-gallery.png") });
    await card.getByRole("button", { name: "Open image lab" }).tap();
    await expect(page).toHaveURL(/\/lab\/touch.jpg$/);
  });
});
