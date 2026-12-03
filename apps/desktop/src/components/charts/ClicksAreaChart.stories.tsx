import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { GLOBAL_DAILY_CLICKS, INITIAL_LINKS } from "@/lib/mock-data";
import { ClicksAreaChart } from "./ClicksAreaChart";

const meta = {
  title: "Charts/ClicksAreaChart",
  component: ClicksAreaChart,
  args: { points: INITIAL_LINKS[0].dailySeries },
  decorators: [
    (Story) => (
      <div class="max-w-[860px] rounded-[12px] border border-app-border bg-app-surface p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ClicksAreaChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PerLink: Story = {};
export const Global: Story = { args: { points: GLOBAL_DAILY_CLICKS, height: 235 } };
export const SevenDays: Story = { args: { points: GLOBAL_DAILY_CLICKS.slice(-7) } };
