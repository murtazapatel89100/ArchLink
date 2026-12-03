import type { Meta, StoryObj } from "storybook-solidjs-vite";
import TokensScreen from "./TokensScreen";

const meta = {
  title: "Screens/Tokens",
  component: TokensScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof TokensScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const CreateModalOpen: Story = { args: { openCreateInitially: true } };
