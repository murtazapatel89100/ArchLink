import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Checkbox } from "./Checkbox";

const meta = {
  title: "UI/Checkbox",
  component: Checkbox,
  args: { checked: false, onChange: () => {} },
  parameters: { layout: "centered" },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scope: Story = {
  render: () => {
    const [checked, setChecked] = createSignal(true);
    return (
      <Checkbox
        checked={checked()}
        onChange={setChecked}
        label="links:write"
        monoLabel
        description="Create new short links, custom aliases, and delete owned short links."
      />
    );
  },
};

export const Plain: Story = {
  render: () => {
    const [checked, setChecked] = createSignal(false);
    return <Checkbox checked={checked()} onChange={setChecked} label="Remember this server" />;
  },
};
