import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Copy, Trash2 } from "@/components/icons";
import { IconButton } from "./IconButton";

const meta = {
  title: "UI/IconButton",
  component: IconButton,
  args: { label: "Copy link", shortcut: "C", children: <Copy size={16} strokeWidth={1.5} /> },
  argTypes: {
    variant: { control: "inline-radio", options: ["ghost", "secondary", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md"] },
    tooltipSide: { control: "inline-radio", options: ["top", "right", "bottom"] },
  },
  parameters: { layout: "centered" },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ghost: Story = {};
export const Secondary: Story = { args: { variant: "secondary" } };
export const Danger: Story = {
  args: {
    variant: "danger",
    label: "Delete",
    shortcut: undefined,
    children: <Trash2 size={16} strokeWidth={1.5} />,
  },
};
export const Small: Story = { args: { size: "sm" } };
