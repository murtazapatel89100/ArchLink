import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ArchLogoTile } from "./ArchLogoTile";

const meta = {
  title: "UI/ArchLogoTile",
  component: ArchLogoTile,
  args: { size: 32, radius: 8 },
  argTypes: {
    size: { control: "inline-radio", options: [16, 20, 24, 32, 40] },
    radius: { control: "inline-radio", options: [4, 6, 8, 10] },
  },
  parameters: { layout: "centered" },
} satisfies Meta<typeof ArchLogoTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Sizes: Story = {
  render: () => (
    <div class="flex items-end gap-4">
      <For each={[16, 20, 24, 32, 40] as const}>
        {(size) => <ArchLogoTile size={size} radius={size <= 16 ? 4 : size <= 24 ? 6 : 8} />}
      </For>
    </div>
  ),
};
