import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dismissToast, pushToast, toasts } from "./toast";

describe("toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    for (const t of toasts()) dismissToast(t.id);
  });
  afterEach(() => vi.useRealTimers());

  it("pushes a toast with a type", () => {
    pushToast("Saved", "success");
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]).toMatchObject({ text: "Saved", type: "success" });
  });

  it("keeps at most three toasts, dropping the oldest", () => {
    for (const n of [1, 2, 3, 4]) pushToast(`t${n}`);
    expect(toasts().map((t) => t.text)).toEqual(["t2", "t3", "t4"]);
  });

  it("auto-dismisses after 3.6 seconds", () => {
    pushToast("bye");
    vi.advanceTimersByTime(3599);
    expect(toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toasts()).toHaveLength(0);
  });

  it("can be dismissed manually", () => {
    pushToast("x");
    dismissToast(toasts()[0].id);
    expect(toasts()).toHaveLength(0);
  });
});
