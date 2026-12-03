import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Kbd } from "./Kbd";

const meta = {
  title: "UI/Kbd",
  component: Kbd,
  args: { children: "Ctrl+K" },
  parameters: { layout: "centered" },
} satisfies Meta<typeof Kbd>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Shortcuts: Story = {
  render: () => (
    <div class="flex items-center gap-2">
      <Kbd>Ctrl+K</Kbd>
      <Kbd>Ctrl+Shift+L</Kbd>
      <Kbd>N</Kbd>
      <Kbd>Esc</Kbd>
    </div>
  ),
};
