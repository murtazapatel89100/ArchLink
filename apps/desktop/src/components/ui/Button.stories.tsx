import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ArrowRight, Plus } from "@/components/icons";
import { Button } from "./Button";

const meta = {
  title: "UI/Button",
  component: Button,
  args: { children: "Button", variant: "secondary", size: "md" },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "ghost", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: "primary", children: "Shorten" } };
export const Secondary: Story = { args: { variant: "secondary" } };
export const Ghost: Story = { args: { variant: "ghost" } };
export const Danger: Story = { args: { variant: "danger", children: "Delete" } };
export const Loading: Story = {
  args: { variant: "primary", loading: true, children: "Shortening" },
};
export const Disabled: Story = { args: { disabled: true, children: "Disabled" } };
export const Small: Story = { args: { size: "sm", children: "Small" } };

export const WithIcons: Story = {
  render: () => (
    <div class="flex flex-wrap items-center gap-2.5">
      <Button variant="primary" leftIcon={<Plus size={16} strokeWidth={2.2} />}>
        New link
      </Button>
      <Button variant="secondary" rightIcon={<ArrowRight size={14} />}>
        Continue
      </Button>
    </div>
  ),
};

export const AllVariants: Story = {
  render: () => (
    <div class="space-y-3">
      <div class="flex flex-wrap items-center gap-2.5">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
      </div>
      <div class="flex flex-wrap items-center gap-2.5">
        <Button size="sm" variant="primary">
          Primary
        </Button>
        <Button size="sm" variant="secondary">
          Secondary
        </Button>
        <Button size="sm" variant="ghost">
          Ghost
        </Button>
        <Button size="sm" variant="danger">
          Danger
        </Button>
      </div>
    </div>
  ),
};
