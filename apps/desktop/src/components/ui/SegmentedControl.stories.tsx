import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { SegmentedControl } from "./SegmentedControl";

const meta = {
  title: "UI/SegmentedControl",
  component: SegmentedControl,
  args: { options: [], value: "", onChange: () => {} },
  parameters: { layout: "centered" },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Range: Story = {
  render: () => {
    const [value, setValue] = createSignal<"7d" | "30d" | "90d" | "365d">("30d");
    return (
      <SegmentedControl
        value={value()}
        onChange={setValue}
        options={[
          { value: "7d", label: "7d" },
          { value: "30d", label: "30d" },
          { value: "90d", label: "90d" },
          { value: "365d", label: "365d" },
        ]}
      />
    );
  },
};

export const WithCounts: Story = {
  render: () => {
    const [value, setValue] = createSignal<"all" | "active" | "expired">("all");
    return (
      <SegmentedControl
        size="sm"
        value={value()}
        onChange={setValue}
        options={[
          { value: "all", label: "All", count: 137 },
          { value: "active", label: "Active", count: 121 },
          { value: "expired", label: "Expired", count: 16 },
        ]}
      />
    );
  },
};
