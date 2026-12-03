import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "./Button";
import { Tooltip } from "./Tooltip";

const meta = {
  title: "UI/Tooltip",
  component: Tooltip,
  args: { label: "Command palette", shortcut: "Ctrl+K", children: <Button>Hover me</Button> },
  argTypes: { side: { control: "inline-radio", options: ["top", "right", "bottom"] } },
  parameters: { layout: "centered" },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Top: Story = {};
export const Right: Story = { args: { side: "right" } };
export const Bottom: Story = { args: { side: "bottom" } };
export const WithoutShortcut: Story = { args: { shortcut: undefined, label: "Copy" } };
