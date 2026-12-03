import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { CreateLinkForm } from "./CreateLinkForm";

const meta = {
  title: "Links/CreateLinkForm",
  component: CreateLinkForm,
  decorators: [
    (Story) => (
      <div class="max-w-[520px] rounded-[12px] border border-app-border bg-app-surface p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CreateLinkForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const InModal: Story = { args: { inModal: true, onDone: () => {} } };

export const PrefilledFromClipboard: Story = {
  args: { inModal: true, initialUrl: "https://github.com/murtazapatel89100/ArchCalc/releases" },
};

export const AliasTaken: Story = { args: { simulateError: "409" } };

export const RateLimited: Story = { args: { simulateError: "429" } };
