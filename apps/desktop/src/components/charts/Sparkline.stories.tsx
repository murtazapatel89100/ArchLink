import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { INITIAL_LINKS } from "@/lib/mock-data";
import { Sparkline } from "./Sparkline";

const meta = {
  title: "Charts/Sparkline",
  component: Sparkline,
  args: { data: INITIAL_LINKS[0].sparkline },
  parameters: { layout: "centered" },
} satisfies Meta<typeof Sparkline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Muted: Story = { args: { muted: true } };
export const NoClicks: Story = { args: { data: new Array(14).fill(0) } };
