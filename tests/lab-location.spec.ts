import type { Page } from "@playwright/test";
import { test, expect, galleryItem, timestamp } from "./fixtures";

async function mockMedia(page: Page, kind: "image" | "video" = "image", hasLocation = false) {
  let media: Record<string, unknown> = {
    ...galleryItem("no-gps.jpg", "no-gps"), hf_path: "",
    lat: hasLocation ? 47.5 : null, lng: hasLocation ? 19.05 : null, altitude: null,
    ...(kind === "image" ? { detections: [], has_trash: false, confidence: 0 } : {
      media_id: "video-parent", label: "Glass", confidence: 0.9,
      bbox: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 }, timestamp_in_video: 1,
      frame_hf_path: "", created_at: timestamp,
    }),
  };
  await page.route("**/api/lab/image/no-gps", (route) => route.fulfill({
    status: kind === "image" ? 200 : 404,
    json: kind === "image" ? media : { detail: "Not an image" },
  }));
  await page.route("**/api/lab/video/no-gps", (route) => route.fulfill({ json: media }));
  await page.route("**/api/lab/no-gps", (route) => {
    media = { ...media, ...route.request().postDataJSON() };
    return route.fulfill({ json: media });
  });
  await page.goto("/lab/no-gps");
}

for (const [kind, latitude, longitude] of [["image", 47.4979, 19.0402], ["video", 0, 0]] as const) {
  test(`uses current location for ${kind} media without GPS and saves through the existing form`, async ({ page, context }, testInfo) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude, longitude });
    await mockMedia(page, kind);
    const useLocation = page.getByRole("button", { name: "Use my location", exact: true });
    await expect(useLocation).toBeVisible();
    await expect(page.locator("#save-minimap-location-btn")).toBeDisabled();
    await useLocation.screenshot({ path: testInfo.outputPath("use-my-location.png") });
    await useLocation.click();
    await expect(page.locator("#latitude")).toHaveValue(String(latitude));
    await expect(page.locator("#longitude")).toHaveValue(String(longitude));
    await expect(page.locator("#altitude")).toHaveValue("");
    await expect(page.locator(".leaflet-container")).toBeVisible();
    const request = page.waitForRequest((result) => result.method() === "PATCH");
    await page.locator("#save-minimap-location-btn").click();
    expect((await request).postDataJSON()).toEqual({ item_type: kind, lat: latitude, lng: longitude });
    await page.reload();
    await expect(page.locator("#latitude")).toHaveValue(String(latitude));
    await expect(page.locator("#longitude")).toHaveValue(String(longitude));
  });
}

test("denied location access preserves manual entry and lets the user retry", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: (_success: PositionCallback, error?: PositionErrorCallback) => error?.({
        code: 1, message: "Permission denied", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
      }),
    } });
  });
  await mockMedia(page);
  const button = page.getByRole("button", { name: "Use my location", exact: true });
  await button.click();
  await expect(page.getByText("Unable to retrieve your location.", { exact: true })).toBeVisible();
  await expect(button).toBeEnabled();
  await expect(page.locator("#latitude")).toHaveValue("");
  await expect(page.locator("#longitude")).toHaveValue("");
  await page.locator("#latitude").fill("47.5");
  await page.locator("#longitude").fill("19.05");
  await expect(page.locator("#save-minimap-location-btn")).toBeEnabled();
});

test("unsupported geolocation shows a useful error without disabling the form", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "geolocation", { configurable: true, value: undefined }));
  await mockMedia(page);
  const button = page.getByRole("button", { name: "Use my location", exact: true });
  await button.click();
  await expect(page.getByText("Geolocation is not supported by your browser.", { exact: true })).toBeVisible();
  await expect(button).toBeEnabled();
  await expect(page.locator("#latitude")).toBeEnabled();
});

test("media with existing GPS keeps its current map and coordinates", async ({ page }) => {
  await mockMedia(page, "image", true);
  await expect(page.locator("#latitude")).toHaveValue("47.5");
  await expect(page.locator("#longitude")).toHaveValue("19.05");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.getByRole("button", { name: "Use my location", exact: true })).toHaveCount(0);
});
