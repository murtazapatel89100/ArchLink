import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { actions } from "@/lib/store";
import { OfflineBanner } from "./OfflineBanner";

const meta = {
  title: "Shell/OfflineBanner",
  component: OfflineBanner,
  decorators: [
    (Story) => {
      actions.setOffline(true);
      return <Story />;
    },
  ],
} satisfies Meta<typeof OfflineBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shown while the active server is unreachable; Retry clears it. */
export const Unreachable: Story = {};
