import type { Meta, StoryObj } from "storybook-solidjs-vite";
import AnalyticsOverviewScreen from "./AnalyticsOverviewScreen";

const meta = {
  title: "Screens/Analytics",
  component: AnalyticsOverviewScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AnalyticsOverviewScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
