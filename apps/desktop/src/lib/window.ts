import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

// Window controls for the frameless Tauri window. Outside Tauri (Storybook, plain browser)
// they are no-ops so components render and behave without a native host.

export const inTauri = () => isTauri();

export async function minimizeWindow() {
  if (inTauri()) await getCurrentWindow().minimize();
}

export async function toggleMaximizeWindow() {
  if (inTauri()) await getCurrentWindow().toggleMaximize();
}

export async function closeWindow() {
  if (inTauri()) await getCurrentWindow().close();
}

export async function isWindowMaximized() {
  return inTauri() ? getCurrentWindow().isMaximized() : false;
}

export function onWindowResized(handler: () => void) {
  if (!inTauri()) return () => {};
  const unlisten = getCurrentWindow().onResized(handler);
  return () => {
    void unlisten.then((fn) => fn());
  };
}
