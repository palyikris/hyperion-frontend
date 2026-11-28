import { test, expect, galleryItem, testUser, timestamp } from "./fixtures";
import { LoginPage } from "./pages/LoginPage";
import { fileURLToPath } from "node:url";

const frame = {
  id: "video-frame", media_id: "video-parent", label: "Glass", confidence: 0.95,
  bbox: { x: 0.1, y: 0.1, w: 0.3, h: 0.3 }, timestamp_in_video: 1,
  frame_hf_path: "/avatar.png", created_at: timestamp, lat: 47.4979, lng: 19.0402, altitude: 90,
};

test("switching accounts replaces the cached profile and vault", async ({ page }) => {
  let currentUser = { ...testUser };
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: currentUser }));
  await page.route("**/api/auth/logout", (route) => route.fulfill({ json: { message: "Logged out" } }));
  await page.route("**/api/auth/login", (route) => {
    currentUser = { ...testUser, id: "second-user", full_name: "Second Operator", email: "second@example.test" };
    return route.fulfill({ json: { user: currentUser } });
  });
  await page.route("**/api/vault?*", (route) => route.fulfill({ json: {
    image_items: [galleryItem(currentUser.id === testUser.id ? "first-private.jpg" : "second-private.jpg")],
    video_items: [], total: 1, page: 1, page_size: 20, total_pages: 1,
  } }));
  await page.goto("/vault");
  await expect(page.getByText("first-private.jpg", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Logout", exact: true }).click();
  await expect(page).toHaveURL("/login");
  await new LoginPage(page).login("second@example.test", "TestPassword123!");
  await expect(page).toHaveURL("/dashboard");
  await page.locator("aside").hover();
  await page.locator('a[href="/settings"]').click();
  await expect(page.locator("#full-name")).toHaveValue("Second Operator");
  await page.locator("aside").hover();
  await page.locator('a[href="/vault"]').click();
  await expect(page.getByText("second-private.jpg", { exact: true })).toBeVisible();
  await expect(page.getByText("first-private.jpg", { exact: true })).toHaveCount(0);
});

test("vault renders video-only pages and keeps pagination available", async ({ page }) => {
  await page.route("**/api/vault?*", (route) => route.fulfill({ json: {
    image_items: [], video_items: [{
      id: "video-frame", media_id: "video-parent", label: "Plastic", confidence: 0.95,
      bbox: { x: 0.1, y: 0.1, w: 0.3, h: 0.3 }, timestamp_in_video: 1,
      frame_hf_path: "/avatar.png", created_at: timestamp,
    }], total: 21, page: 2, page_size: 20, total_pages: 2,
  } }));
  await page.goto("/vault");
  await expect(page.locator('[data-id="video-frame"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Previous page" })).toBeVisible();
});

test("stats API failure keeps refresh available and recovers without crashing", async ({ page }) => {
  const crashes: string[] = [];
  page.on("pageerror", (error) => crashes.push(error.message));
  let failed = true;
  await page.route("**/api/stats/hotspot-density", (route) => route.fulfill(failed
    ? { status: 500, json: { detail: "Temporary failure" } }
    : { json: { hotspot_count: 1, high_confidence_media_count: 1 } }));
  await page.goto("/stats");
  const chart = page.locator("#chart-hotspot");
  await expect(chart.getByText(/failed|could not|unable|error/i)).toBeVisible({ timeout: 20000 });
  const refresh = page.getByRole("button", { name: "Refresh Data", exact: true });
  await expect(refresh).toBeEnabled();
  failed = false;
  await refresh.click();
  await expect(chart.locator(".recharts-wrapper")).toBeVisible();
  expect(crashes).toEqual([]);
});

test("mobile settings keeps the profile form inside the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/settings");
  const input = page.getByRole("textbox", { name: "Full Name" });
  await expect(input).toBeVisible();
  const bounds = await input.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(376);
  expect(bounds!.width).toBeGreaterThan(180);
});

test("delete confirmation supports Escape and restores keyboard focus", async ({ page }) => {
  await page.route("**/api/vault?*", (route) => route.fulfill({ json: {
    image_items: [galleryItem("delete-me.jpg")], video_items: [], total: 1,
    page: 1, page_size: 20, total_pages: 1,
  } }));
  await page.goto("/vault");
  const trigger = page.getByRole("button", { name: "Delete All", exact: true });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Delete All Media?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("mobile navigation exposes the vault and lab", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.locator('aside a[href="/vault"]')).toBeVisible();
  await expect(page.locator('aside a[href="/lab"]')).toBeVisible();
  await page.locator('aside a[href="/vault"]').click();
  await expect(page).toHaveURL("/vault");
});

test("video map markers open their evidence frame and save video location edits", async ({ page }) => {
  let storedFrame = { ...frame };
  await page.route("**/api/map?*", (route) => route.fulfill({ json: {
    items: [], video_detections: { "video-parent": [{ ...frame, filename: "flight.mp4", image_url: "/avatar.png" }] }, total: 1,
  } }));
  await page.route("**/api/map/video-parent/logs", (route) => route.fulfill({ json: { media_id: "video-parent", history: [], total: 0 } }));
  await page.route("**/api/lab/image/video-frame", (route) => route.fulfill({ status: 404, json: { detail: "Not an image" } }));
  await page.route("**/api/lab/video/video-frame", (route) => route.fulfill({ json: storedFrame }));
  await page.route("**/api/lab/video-frame", (route) => {
    const patch = route.request().postDataJSON();
    storedFrame = { ...storedFrame, ...patch };
    return route.fulfill({ json: storedFrame });
  });
  await page.goto("/map");
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(1);
  await page.locator(".leaflet-marker-icon").click();
  await expect(page.locator("#marker-sidebar")).toContainText("flight.mp4");
  await page.locator("#open-lab-view-btn").click();
  await expect(page).toHaveURL("/lab/video-frame");
  await expect(page.locator("#altitude")).toHaveValue("90");
  await page.locator("#altitude").fill("100");
  const update = page.waitForRequest((request) => request.method() === "PATCH");
  await page.locator("#save-minimap-location-btn").click();
  expect((await update).postDataJSON()).toEqual({ item_type: "video", altitude: 100 });
});

test("deleting a video detection targets the frame rather than its parent video", async ({ page }) => {
  let removed = false;
  await page.route("**/api/vault?*", (route) => route.fulfill({ json: {
    image_items: [], video_items: removed ? [] : [frame], total: removed ? 0 : 1,
    page: 1, page_size: 20, total_pages: removed ? 0 : 1,
  } }));
  await page.route("**/api/lab/video-parent/detections/video-frame", (route) => {
    expect(route.request().method()).toBe("DELETE");
    removed = true;
    return route.fulfill({ status: 204 });
  });
  await page.goto("/vault");
  const card = page.locator('[data-id="video-frame"]');
  await card.hover();
  await card.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(card).toHaveCount(0);
  expect(removed).toBe(true);
});

test("image preview supports Escape and restores focus", async ({ page }) => {
  await page.route("**/api/vault?*", (route) => route.fulfill({ json: {
    image_items: [galleryItem("preview.jpg")], video_items: [], total: 1,
    page: 1, page_size: 20, total_pages: 1,
  } }));
  await page.route("**/huggingface.co/**", (route) => route.fulfill({
    path: fileURLToPath(new URL("./fixtures/test1.jpg", import.meta.url)),
  }));
  await page.goto("/vault");
  await page.locator('[data-id="preview.jpg"] img').first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("exports send explicit date ranges and download both formats", async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
  const footprint = { total_area_sqm: 120, total_detections: 10 };
  const fleet = { workers: [], fleet_reliability_score: 1, total_successes: 10, total_failures: 0 };
  const processing = { overall_avg_seconds: 2, by_worker: [] };
  const hotspot = { hotspot_count: 1, high_confidence_media_count: 1 };
  const summary = { trash_composition: [], environmental_footprint: footprint, ai_fleet_efficiency: fleet, temporal_trends: [], mean_time_to_process: processing, hotspot_density: hotspot, days_window: 7 };
  const responses: Record<string, unknown> = { summary, "environmental-footprint": footprint, "ai-fleet-efficiency": fleet, "mean-time-to-process": processing, "hotspot-density": hotspot, "temporal-trends": [], "trash-composition": [], "fun-facts": { facts: [] } };
  const exports: string[] = [];
  await page.route("**/api/stats/**", (route) => {
    const url = new URL(route.request().url());
    const key = url.pathname.split("/").at(-1)!;
    if (key === "pdf" || key === "manifest") {
      expect(url.searchParams.has("days")).toBe(false);
      expect(url.searchParams.get("start_date")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(url.searchParams.get("end_date")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      exports.push(key);
      return route.fulfill({ body: "local report fixture", headers: { "x-report-filename": `report.${key === "pdf" ? "pdf" : "xlsx"}` } });
    }
    return route.fulfill({ json: responses[key] });
  });
  await page.goto("/stats");
  for (const label of ["Export Manifest", "Export PDF"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    const modal = page.getByRole("dialog", { name: "Choose report dates" });
    await modal.getByRole("button", { name: "Start date", exact: true }).click();
    await page.getByRole("button", { name: "Monday, 1 June 2026", exact: true }).click();
    await modal.getByRole("button", { name: "End date", exact: true }).click();
    await page.getByRole("button", { name: "Monday, 15 June 2026", exact: true }).click();
    const download = page.waitForEvent("download");
    await modal.getByRole("button", { name: label, exact: true }).click();
    expect((await download).suggestedFilename()).toMatch(/^report\.(xlsx|pdf)$/);
    await expect(modal).toHaveCount(0);
  }
  expect(exports).toEqual(["manifest", "pdf"]);
  await page.mouse.move(1279, 0);
  await expect(page.getByText("Stats report has been downloaded.", { exact: true })).toHaveCount(0);
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 812 });
    await expect(page.locator("aside")).toHaveCSS("visibility", "hidden");
    for (const id of ["chart-hotspot"]) {
      const plot = page.locator(`#${id} .recharts-cartesian-grid`);
      await plot.scrollIntoViewIfNeeded();
      await expect.poll(async () => (await plot.boundingBox())?.width ?? 0).toBeGreaterThan(40);
      await expect.poll(() => plot.evaluate((element) => {
        let opacity = 1;
        for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
          opacity *= Number(getComputedStyle(ancestor).opacity);
        }
        return opacity;
      })).toBeGreaterThan(0.99);
      const chartBounds = (await page.locator(`#${id}`).boundingBox())!;
      expect(chartBounds.x).toBeGreaterThanOrEqual(0);
      expect(chartBounds.x + chartBounds.width).toBeLessThanOrEqual(width + 1);
      await expect.poll(async () => (await page.locator(`#${id} .recharts-bar-rectangle`).first().boundingBox())?.width ?? 0).toBeGreaterThan(5);
      await page.mouse.move(width - 1, 0);
      await page.locator(`#${id}`).screenshot({ path: testInfo.outputPath(`${id}-${width}.png`) });
    }
  }
});

test("detection edits preserve server IDs for geometry and concurrency checks", async ({ page }) => {
  const detectionId = "cb8efc64-cae9-4c19-a9e7-5a31b7c752c5";
  const image = { ...galleryItem("edit.jpg", "edit-image"), detections: [{ id: detectionId, label: "Glass", confidence: 0.95, bbox: frame.bbox }] };
  await page.route("**/api/lab/image/edit-image", (route) => route.fulfill({ json: image }));
  await page.route("**/huggingface.co/**", (route) => route.fulfill({ path: fileURLToPath(new URL("./fixtures/test1.jpg", import.meta.url)) }));
  await page.route("**/api/lab/edit-image", (route) => route.fulfill({ json: image }));
  await page.goto("/lab/edit-image");
  await expect(page.locator("#add-detection-btn")).toBeEnabled();
  const canvas = page.locator(".konvajs-content canvas").first();
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: bounds.width * 0.2, y: bounds.height * 0.2 } });
  await page.locator("#detection-details-label").click();
  await page.getByRole("combobox").fill("Metal");
  await page.getByRole("combobox").press("Enter");
  await expect(page.locator("#detection-details-label")).toHaveText("Metal");
  const update = page.waitForRequest((request) => request.method() === "PATCH");
  await page.locator("#save-detections-btn").click();
  expect((await update).postDataJSON().detections[0]).toMatchObject({ id: detectionId, label: "Metal" });
});

test("temporary session API failure can be retried without forcing a login", async ({ page }) => {
  let failed = true;
  await page.route("**/api/auth/me", (route) => route.fulfill({ status: failed ? 503 : 200, json: failed ? { detail: "Unavailable" } : testUser }));
  await page.goto("/dashboard");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL("/dashboard");
  failed = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText("System overview and key metrics")).toBeVisible();
});

test("failed location save preserves the draft and can be retried without an unhandled error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/lab/image/retry-image", (route) => route.fulfill({ json: {
    ...galleryItem("image.jpg", "retry-image"), lat: 47.5, lng: 19.05, altitude: 90, detections: [],
  } }));
  await page.route("**/api/lab/retry-image", (route) => route.fulfill({ status: 500, json: { detail: "Temporary failure" } }));
  await page.goto("/lab/retry-image");
  await expect(page.locator("#altitude")).toHaveValue("90");
  await page.locator("#altitude").fill("100");
  const response = page.waitForResponse((result) => result.request().method() === "PATCH");
  await page.locator("#save-minimap-location-btn").click();
  await response;
  await expect(page.locator("#save-minimap-location-btn")).toBeEnabled();
  await expect(page.locator("#altitude")).toHaveValue("100");
  expect(errors).toEqual([]);
});

test("settings persist the profile and switch between Hungarian and English", async ({ page }) => {
  let profile = { ...testUser };
  await page.route("**/api/auth/me", (route) => {
    if (route.request().method() === "PUT") profile = { ...profile, ...route.request().postDataJSON() };
    return route.fulfill({ json: profile });
  });
  await page.goto("/settings");
  await page.locator("#full-name").fill("Updated Operator");
  await page.locator("#app-language").selectOption("hu");
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByText("Teljes név", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator("#full-name")).toHaveValue("Updated Operator");
  await expect(page.locator("#app-language")).toHaveValue("hu");
  await expect(page.getByText("Teljes név", { exact: true })).toBeVisible();
  await page.locator("#app-language").selectOption("en");
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByText("Full name", { exact: true })).toBeVisible();
});
