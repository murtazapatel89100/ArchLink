import type { Meta, StoryObj } from "storybook-solidjs-vite";
import UsersScreen from "./UsersScreen";

const meta = {
  title: "Screens/Users",
  component: UsersScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof UsersScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
