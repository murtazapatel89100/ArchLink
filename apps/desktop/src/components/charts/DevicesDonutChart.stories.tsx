import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { INITIAL_LINKS } from "@/lib/mock-data";
import { DevicesDonutChart } from "./DevicesDonutChart";

const meta = {
  title: "Charts/DevicesDonutChart",
  component: DevicesDonutChart,
  args: { devices: INITIAL_LINKS[0].devices },
  decorators: [
    (Story) => (
      <div class="max-w-[520px] rounded-[12px] border border-app-border bg-app-surface p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DevicesDonutChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
