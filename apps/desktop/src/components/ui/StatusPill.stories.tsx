import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { StatusPill } from "./StatusPill";

const meta = {
  title: "UI/StatusPill",
  component: StatusPill,
  args: { status: "active" },
  argTypes: { status: { control: "inline-radio", options: ["active", "expiring", "expired"] } },
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatusPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {};
export const Expiring: Story = { args: { status: "expiring" } };
export const Expired: Story = { args: { status: "expired" } };
export const CustomAlias: Story = { args: { isCustomAlias: true, showAliasPill: true } };
export const CustomLabel: Story = { args: { status: "expiring", label: "Expires in 12h" } };
