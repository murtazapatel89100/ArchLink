import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { CommandPalette } from "./CommandPalette";

const meta = {
  title: "Shell/CommandPalette",
  component: CommandPalette,
  args: { open: true, onClose: () => {}, onCreateLink: () => {} },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};
