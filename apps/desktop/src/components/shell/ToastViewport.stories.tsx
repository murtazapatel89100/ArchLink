import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "@/components/ui";
import { pushToast } from "@/lib/toast";
import { ToastViewport } from "./ToastViewport";

const meta = {
  title: "Shell/ToastViewport",
  component: ToastViewport,
  decorators: [
    (Story) => (
      <div class="flex gap-2">
        <Button onClick={() => pushToast("Link shortened — go.example.com/aB3xY9k", "success")}>
          Success
        </Button>
        <Button onClick={() => pushToast("Alias “promo” is already taken", "error")}>Error</Button>
        <Button onClick={() => pushToast("Switched to Home server (go.example.com)", "info")}>
          Info
        </Button>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ToastViewport>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Toasts auto-dismiss after 3.6 s; at most three are visible. */
export const Stack: Story = {
  play: () => {
    pushToast("Link shortened — go.example.com/aB3xY9k", "success");
    pushToast("Alias “promo” is already taken", "error");
    pushToast("Switched to Home server (go.example.com)", "info");
  },
};
