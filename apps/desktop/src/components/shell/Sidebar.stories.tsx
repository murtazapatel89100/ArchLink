import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { actions, state } from "@/lib/store";
import { Sidebar } from "./Sidebar";

const meta = {
  title: "Shell/Sidebar",
  component: Sidebar,
  decorators: [
    (Story) => (
      <div class="h-[620px] flex">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

const setCollapsed = (collapsed: boolean) => {
  if (state.sidebarCollapsed !== collapsed) actions.toggleSidebar();
};

export const Expanded: Story = {
  decorators: [
    (Story) => {
      setCollapsed(false);
      actions.setAdmin(true);
      return <Story />;
    },
  ],
};

export const Collapsed: Story = {
  decorators: [
    (Story) => {
      setCollapsed(true);
      return <Story />;
    },
  ],
};

/** Members don't see the Users item. */
export const Member: Story = {
  decorators: [
    (Story) => {
      setCollapsed(false);
      actions.setAdmin(false);
      return <Story />;
    },
  ],
};
