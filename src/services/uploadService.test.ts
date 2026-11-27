import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import imageCompression from "browser-image-compression";
import { api } from "../api/axiosInstance";
import { toastService } from "./toastService";
import { uploadService } from "./uploadService";

vi.mock("../api/axiosInstance", () => ({ api: { post: vi.fn(), delete: vi.fn() } }));
vi.mock("browser-image-compression", () => ({ default: vi.fn() }));
vi.mock("./toastService", () => ({ toastService: { error: vi.fn() } }));
vi.mock("i18next", () => ({ default: { t: (key: string) => key } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.post).mockResolvedValue({ data: { media_ids: ["image-1"] } });
});

it("declares the video MIME type required by the initialization endpoint", async () => {
  vi.mocked(api.post).mockResolvedValue({ data: { media_id: "video-1" } });
  await uploadService.uploadVideoChunked(new File(["video"], "clip.webm", { type: "video/webm" }));
  const [url, body] = vi.mocked(api.post).mock.calls[0];
  expect(url).toBe("/upload/video/init");
  expect((body as FormData).get("content_type")).toBe("video/webm");
  expect((body as FormData).get("total_size")).toBe("5");
  expect((body as FormData).get("total_chunks")).toBe("1");
});

describe("video upload failures", () => {
  it("does not initialize an already cancelled upload", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(uploadService.uploadVideoChunked(
      new File(["video"], "clip.webm", { type: "video/webm" }), undefined, controller.signal,
    )).rejects.toSatisfy(axios.isCancel);
    expect(api.post).not.toHaveBeenCalled();
  });

  it("waits for active chunks before cleaning up a failed upload", async () => {
    let releaseChunk!: () => void;
    const chunkPending = new Promise<void>((resolve) => { releaseChunk = resolve; });
    let firstChunkFailed!: () => void;
    const failed = new Promise<void>((resolve) => { firstChunkFailed = resolve; });
    let attempts = 0;
    vi.mocked(api.post).mockImplementation(async (url, body) => {
      if (url === "/upload/video/init") return { data: { media_id: "video-failed" } };
      const index = (body as FormData).get("chunk_index");
      if (index === "0") {
        if (++attempts === 3) firstChunkFailed();
        throw new Error("Chunk unavailable");
      }
      await chunkPending;
      return { data: {} };
    });
    const result = uploadService.uploadVideoChunked(
      new File([new Uint8Array(2 * 1024 * 1024 + 1)], "clip.webm", { type: "video/webm" }),
    );
    const assertion = expect(result).rejects.toThrow("Chunk unavailable");
    await failed;
    expect(api.delete).not.toHaveBeenCalled();
    releaseChunk();
    await assertion;
    expect(api.delete).toHaveBeenCalledWith("/upload/video/cancel/video-failed");
    expect(vi.mocked(api.post).mock.calls.some(([url]) => String(url).includes("/complete/"))).toBe(false);
  });

  it("does not cancel a completion request with an uncertain server result", async () => {
    vi.mocked(api.post).mockImplementation(async (url) => {
      if (String(url).includes("/complete/")) throw new Error("Response lost");
      return { data: { media_id: "video-completing" } };
    });
    await expect(uploadService.uploadVideoChunked(
      new File(["video"], "clip.webm", { type: "video/webm" }),
    )).rejects.toThrow("Response lost");
    expect(api.delete).not.toHaveBeenCalled();
  });
});

describe("image upload preparation", () => {
  it("does not start compression or a request when already cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(uploadService.uploadFiles(
      [new File(["image"], "photo.jpg", { type: "image/jpeg" })], undefined, controller.signal,
    )).rejects.toSatisfy(axios.isCancel);
    expect(imageCompression).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("passes cancellation through compression without a misleading error toast", async () => {
    const controller = new AbortController();
    vi.mocked(imageCompression).mockImplementation(async (_file, options) => {
      expect(options?.signal).toBe(controller.signal);
      controller.abort();
      throw new Error("Compression aborted");
    });
    await expect(uploadService.uploadFiles(
      [new File(["image"], "photo.jpg", { type: "image/jpeg" })], undefined, controller.signal,
    )).rejects.toSatisfy(axios.isCancel);
    expect(toastService.error).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("does not send prepared files if cancellation happened while awaiting compression", async () => {
    const controller = new AbortController();
    const file = new File(["image"], "photo.jpg", { type: "image/jpeg" });
    vi.mocked(imageCompression).mockImplementation(async () => {
      controller.abort();
      return file;
    });
    await expect(uploadService.uploadFiles([file], undefined, controller.signal))
      .rejects.toSatisfy(axios.isCancel);
    expect(api.post).not.toHaveBeenCalled();
  });

  it("uploads TIFF directly instead of attempting unsupported browser compression", async () => {
    const file = new File(["tiff"], "photo.tif", { type: "image/tiff" });
    await uploadService.uploadFiles([file]);
    expect(imageCompression).not.toHaveBeenCalled();
    const body = vi.mocked(api.post).mock.calls[0][1] as FormData;
    expect((body.get("files") as File).name).toBe("photo.tif");
    expect(toastService.error).not.toHaveBeenCalled();
  });

  it("retains the compressed MIME type and original filename and modification time", async () => {
    const file = new File(["image"], "photo.png", { type: "image/png", lastModified: 123 });
    vi.mocked(imageCompression).mockResolvedValue(new File(["jpeg"], "blob", { type: "image/jpeg" }));
    await uploadService.uploadFiles([file]);
    const body = vi.mocked(api.post).mock.calls[0][1] as FormData;
    const uploaded = body.get("files") as File;
    expect(uploaded.name).toBe(file.name);
    expect(uploaded.type).toBe("image/jpeg");
    expect(uploaded.lastModified).toBe(123);
  });
});
