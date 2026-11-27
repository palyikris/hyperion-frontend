import { useSyncExternalStore } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../store";

const changeEvent = "hyperion:image-preview-effects";
const currentPreferences = new Map<string, boolean>();

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key) currentPreferences.delete(event.key);
    else currentPreferences.clear();
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, onChange);
  };
}

export function useImagePreviewEffects() {
  const userId = useSelector((state: RootState) => state.user.user?.id);
  const key = userId ? `hyperion:image-preview-effects:${userId}` : null;
  const enabled = useSyncExternalStore(subscribe, () => {
    if (!key) return true;
    if (currentPreferences.has(key)) return currentPreferences.get(key)!;
    try { return localStorage.getItem(key) !== "false"; } catch { return true; }
  }, () => true);

  const setEnabled = (value: boolean) => {
    if (!key) return;
    currentPreferences.set(key, value);
    try { localStorage.setItem(key, String(value)); } catch { /* Keep the preference for this session. */ }
    window.dispatchEvent(new Event(changeEvent));
  };

  return { enabled, setEnabled };
}
