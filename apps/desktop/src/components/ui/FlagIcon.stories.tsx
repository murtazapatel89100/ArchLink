import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { FlagIcon } from "./FlagIcon";

const meta = {
  title: "UI/FlagIcon",
  component: FlagIcon,
  args: { code: "IN" },
  argTypes: { code: { control: "inline-radio", options: ["IN", "US", "DE", "GB", "FR", "XX"] } },
  parameters: { layout: "centered" },
} satisfies Meta<typeof FlagIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AllCodes: Story = {
  render: () => (
    <div class="flex flex-col gap-2 text-[13px] text-text-primary">
      <For each={["IN", "US", "DE", "GB", "FR", "XX"] as const}>
        {(code) => (
          <div class="flex items-center gap-2">
            <FlagIcon code={code} />
            <span class="font-mono">{code === "XX" ? "unknown" : code}</span>
          </div>
        )}
      </For>
    </div>
  ),
};
