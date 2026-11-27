import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DecryptText } from "./DecryptText";

const preferences = vi.hoisted(() => ({ reducedMotion: false }));
vi.mock("framer-motion", async (importOriginal) => ({
  ...await importOriginal<typeof import("framer-motion")>(),
  useInView: () => true,
  useReducedMotion: () => preferences.reducedMotion,
}));

beforeEach(() => {
  preferences.reducedMotion = false;
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

it("shows complete translations when replacement text is longer or shorter", () => {
  const { rerender } = render(<DecryptText text="Map" />);
  act(() => vi.runAllTimers());
  expect(screen.getByText("Map")).toBeVisible();
  rerender(<DecryptText text="Térkép és elemzések" />);
  act(() => vi.runAllTimers());
  expect(screen.getByText("Térkép és elemzések")).toBeVisible();
  rerender(<DecryptText text="Map" />);
  act(() => vi.runAllTimers());
  expect(screen.getByText("Map")).toBeVisible();
});

it("keeps text static and immediately updates it with reduced motion", () => {
  preferences.reducedMotion = true;
  const { rerender } = render(<DecryptText text="Map" />);
  rerender(<DecryptText text="Térkép és elemzések" />);
  expect(screen.getByText("Térkép és elemzések")).toBeVisible();
  act(() => vi.advanceTimersByTime(100));
  expect(screen.getByText("Térkép és elemzések")).toBeVisible();
});
