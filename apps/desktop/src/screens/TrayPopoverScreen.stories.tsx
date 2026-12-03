import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TrayPopoverScreen } from "./TrayPopoverScreen";

const meta = {
  title: "Screens/TrayPopover",
  component: TrayPopoverScreen,
} satisfies Meta<typeof TrayPopoverScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Form: Story = {};

export const Copied: Story = { args: { initialCode: "aB3xY9k" } };
