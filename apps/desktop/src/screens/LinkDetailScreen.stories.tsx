import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { LinkDetailScreen } from "./LinkDetailScreen";

const meta = {
  title: "Screens/LinkDetail",
  component: LinkDetailScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LinkDetailScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = { args: { code: "aB3xY9k" } };

export const Expiring: Story = { args: { code: "promo" } };

export const Expired: Story = { args: { code: "talk-slides" } };

export const NoClicks: Story = { args: { code: "q4-report" } };

export const NotFound: Story = { args: { code: "does-not-exist" } };
