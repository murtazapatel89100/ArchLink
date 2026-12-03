import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TitleBar } from "./TitleBar";

const meta = {
  title: "Shell/TitleBar",
  component: TitleBar,
  args: { onOpenCommandPalette: () => {} },
} satisfies Meta<typeof TitleBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Window buttons are no-ops outside Tauri. */
export const Default: Story = {};
