import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../api/axiosInstance";
import { statsService } from "./statsService";

vi.mock("../api/axiosInstance", () => ({ api: { get: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.useRealTimers());

it.each(["exportCleanupManifest", "exportCleanupManifestPdf"] as const)("%s sends the API's inclusive UTC calendar dates", async (method) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-03-01T00:30:00Z"));
  vi.mocked(api.get).mockResolvedValue({ data: new Blob(), headers: {} });
  await statsService[method](7, "hu");
  expect(api.get).toHaveBeenCalledWith(expect.stringMatching(/\/stats\/reports\//), {
    params: { start_date: "2026-02-23", end_date: "2026-03-01", language: "hu" },
    responseType: "blob",
  });
});

it("preserves the overall processing average including items without an assigned worker", async () => {
  vi.mocked(api.get).mockResolvedValue({
    data: {
      overall_avg_seconds: 270,
      by_worker: [
        { worker_name: "Helios", avg_processing_seconds: 60, task_count: 1 },
        { worker_name: "Eos", avg_processing_seconds: 120, task_count: 1 },
        { worker_name: "RetiredTitan", avg_processing_seconds: 300, task_count: 1 },
      ],
    },
  });

  const timing = await statsService.getMeanTimeToProcess();

  expect(timing.overallAvgSeconds).toBe(270);
  expect(timing.byWorker).toHaveLength(3);
});
