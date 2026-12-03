import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ScopeChip } from "./ScopeChip";

const meta = {
  title: "UI/ScopeChip",
  component: ScopeChip,
  args: { scope: "links:read" },
  parameters: { layout: "centered" },
} satisfies Meta<typeof ScopeChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AllScopes: Story = {
  render: () => (
    <div class="flex gap-1.5">
      <ScopeChip scope="links:read" />
      <ScopeChip scope="links:write" />
      <ScopeChip scope="stats:read" />
    </div>
  ),
};
