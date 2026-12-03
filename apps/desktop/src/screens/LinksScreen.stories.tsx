import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { LinksScreen } from "./LinksScreen";

const meta = {
  title: "Screens/Links",
  component: LinksScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LinksScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { viewState: "skeleton" } };

export const Empty: Story = { args: { viewState: "empty" } };
