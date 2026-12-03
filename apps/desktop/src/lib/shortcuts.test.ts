import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installShortcuts } from "./shortcuts";

const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = window) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, ...init }));

describe("installShortcuts", () => {
  const handlers = {
    toggleCommandPalette: vi.fn(),
    quickShorten: vi.fn(),
    newLink: vi.fn(),
  };
  let dispose: () => void;

  beforeEach(() => {
    dispose = installShortcuts(handlers);
  });
  afterEach(() => {
    dispose();
    document.body.innerHTML = "";
  });

  it("Ctrl+K and Cmd+K toggle the command palette", () => {
    press("k", { ctrlKey: true });
    press("K", { metaKey: true });
    expect(handlers.toggleCommandPalette).toHaveBeenCalledTimes(2);
  });

  it("Ctrl+Shift+L triggers quick shorten", () => {
    press("L", { ctrlKey: true, shiftKey: true });
    expect(handlers.quickShorten).toHaveBeenCalledOnce();
    expect(handlers.toggleCommandPalette).not.toHaveBeenCalled();
  });

  it("N opens a new link, but not while typing in an input", () => {
    press("n");
    expect(handlers.newLink).toHaveBeenCalledOnce();

    const input = document.createElement("input");
    document.body.append(input);
    press("n", {}, input);
    expect(handlers.newLink).toHaveBeenCalledOnce();
  });

  it("stops listening after dispose", () => {
    dispose();
    press("k", { ctrlKey: true });
    expect(handlers.toggleCommandPalette).not.toHaveBeenCalled();
    dispose = () => {};
  });
});
