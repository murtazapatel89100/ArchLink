import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { SettingsScreen } from "./SettingsScreen";

const meta = {
  title: "Screens/Settings",
  component: SettingsScreen,
} satisfies Meta<typeof SettingsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
