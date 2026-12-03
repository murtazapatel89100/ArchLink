import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { QrCodeCard } from "./QrCodeCard";

const meta = {
  title: "UI/QrCodeCard",
  component: QrCodeCard,
  args: { shortUrl: "go.example.com/aB3xY9k" },
  parameters: { layout: "centered" },
} satisfies Meta<typeof QrCodeCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithActions: Story = { args: { onCopy: () => {}, onOpen: () => {} } };
export const Compact: Story = { args: { compact: true } };
