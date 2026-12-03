import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

let dispose: (() => void) | undefined;
const mount = (ui: () => JSX.Element) => {
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(ui, root);
  return root;
};

afterEach(() => {
  dispose?.();
  document.body.innerHTML = "";
});

describe("Button", () => {
  it("renders children and handles clicks", () => {
    const onClick = vi.fn();
    const root = mount(() => <Button onClick={onClick}>Shorten</Button>);
    const button = root.querySelector("button");
    expect(button?.textContent).toBe("Shorten");
    expect(button?.type).toBe("button");
    button?.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is disabled while loading", () => {
    const onClick = vi.fn();
    const root = mount(() => (
      <Button loading onClick={onClick}>
        Saving
      </Button>
    ));
    const button = root.querySelector("button");
    expect(button?.disabled).toBe(true);
    button?.click();
    expect(onClick).not.toHaveBeenCalled();
  });
});
