import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dismissToast, pushToast, toasts } from "./toast";

describe("toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    for (const t of toasts()) dismissToast(t.id);
    flush();
  });
  afterEach(() => vi.useRealTimers());

  it("pushes a toast with a type", () => {
    pushToast("Saved", "success");
    flush();
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]).toMatchObject({ text: "Saved", type: "success" });
  });

  it("keeps at most three toasts, dropping the oldest", () => {
    for (const n of [1, 2, 3, 4]) pushToast(`t${n}`);
    flush();
    expect(toasts().map((t) => t.text)).toEqual(["t2", "t3", "t4"]);
  });

  it("auto-dismisses after 3.6 seconds", () => {
    pushToast("bye");
    flush();
    vi.advanceTimersByTime(3599);
    flush();
    expect(toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    flush();
    expect(toasts()).toHaveLength(0);
  });

  it("can be dismissed manually", () => {
    pushToast("x");
    flush();
    dismissToast(toasts()[0].id);
    flush();
    expect(toasts()).toHaveLength(0);
  });
});
