import { fileURLToPath } from "node:url";
import { test, expect, galleryItem, timestamp } from "./fixtures";

test("video-only vault pages retain the source filename and address", async ({ page }) => {
  await page.route("**/api/vault?*", (route) => route.fulfill({ json: {
    image_items: [], video_items: [{
      id: "frame-only", media_id: "parent", filename: "river-survey.mp4",
      label: "Glass", confidence: 0.9, bbox: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 },
      timestamp_in_video: 1.5, frame_hf_path: "/avatar.png", created_at: timestamp,
      address: "Budapest, river bank",
    }], total: 1, page: 1, page_size: 20, total_pages: 1,
  } }));
  await page.goto("/vault");
  await expect(page.getByRole("heading", { name: "river-survey.mp4 - Glass" })).toBeVisible();
  await expect(page.getByText("Budapest, river bank", { exact: false })).toBeVisible();
});

test("opening the Lab navigation in another tab reaches the vault", async ({ page, context }) => {
  await page.goto("/dashboard");
  await page.locator("aside").hover();
  const [popup] = await Promise.all([
    context.waitForEvent("page"),
    page.locator('aside a[href="/lab"]').click({ button: "middle" }),
  ]);
  await expect(popup).toHaveURL(/\/vault$/);
  await expect(popup.locator('input[type="text"]')).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
  await popup.close();
});

test("saving detections preserves an unsaved location draft", async ({ page }) => {
  let media = {
    ...galleryItem("draft.jpg", "draft-image"), lat: 47.5, lng: 19.05, altitude: 90,
    detections: [{ id: "cb8efc64-cae9-4c19-a9e7-5a31b7c752c5", label: "Glass", confidence: 0.9,
      bbox: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 } }],
  };
  await page.route("**/api/lab/image/draft-image", (route) => route.fulfill({ json: media }));
  await page.route("**/api/lab/draft-image", (route) => {
    media = { ...media, ...route.request().postDataJSON() };
    return route.fulfill({ json: media });
  });
  await page.route("**/huggingface.co/**", (route) => route.fulfill({
    path: fileURLToPath(new URL("./fixtures/test1.jpg", import.meta.url)),
  }));
  await page.goto("/lab/draft-image");
  await expect(page.locator("#altitude")).toHaveValue("90");
  await page.locator("#altitude").fill("120");
  const canvas = page.locator(".konvajs-content canvas").first();
  await expect(canvas).toBeVisible();
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: bounds.width * 0.2, y: bounds.height * 0.2 } });
  await page.locator(".lab-actions").first().getByRole("button", { name: "More actions" }).click();
  await page.locator("#delete-selected-detection-btn").click();
  const refreshed = page.waitForResponse("**/api/lab/image/draft-image");
  await page.locator("#save-detections-btn").click();
  await refreshed;
  await expect(page.locator("#altitude")).toHaveValue("120");
  await expect(page.locator("#save-minimap-location-btn")).toBeEnabled();
  await page.locator("#save-minimap-location-btn").click();
  await expect(page.locator("#save-minimap-location-btn")).toBeDisabled();
  await page.reload();
  await expect(page.locator("#altitude")).toHaveValue("120");
});

test("cleaning the last detection on a video returns to the vault", async ({ page }) => {
  let cleaned = false;
  await page.route("**/api/lab/image/clean-frame", (route) => route.fulfill({ status: 404, json: { detail: "Not found" } }));
  await page.route("**/api/lab/video/clean-frame", (route) => route.fulfill({
    status: cleaned ? 404 : 200,
    json: cleaned ? { detail: "Not found" } : {
      id: "clean-frame", media_id: "parent", label: "Glass", confidence: 0.9,
      bbox: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 }, timestamp_in_video: 1,
      frame_hf_path: "/avatar.png", created_at: timestamp,
    },
  }));
  await page.route("**/api/lab/parent/detections", (route) => {
    expect(route.request().method()).toBe("DELETE");
    cleaned = true;
    return route.fulfill({ status: 204 });
  });
  await page.route("**/huggingface.co/**", (route) => route.fulfill({
    path: fileURLToPath(new URL("./fixtures/test1.jpg", import.meta.url)),
  }));
  await page.goto("/lab/clean-frame");
  await expect(page.locator("#add-detection-btn")).toBeEnabled();
  await page.locator(".lab-actions").first().getByRole("button", { name: "More actions" }).click();
  await page.getByRole("button", { name: "Mark all clean", exact: true }).click();
  await expect(page).toHaveURL(/\/vault$/);
  await expect(page.getByText("This media could not be loaded.", { exact: false })).toHaveCount(0);
});
