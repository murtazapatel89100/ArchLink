import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { CreateLinkScreen } from "./CreateLinkScreen";

const meta = {
  title: "Screens/CreateLink",
  component: CreateLinkScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CreateLinkScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
