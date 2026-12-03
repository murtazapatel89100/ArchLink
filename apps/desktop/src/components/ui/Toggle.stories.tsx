import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Toggle } from "./Toggle";

const meta = {
  title: "UI/Toggle",
  component: Toggle,
  args: { checked: false, onChange: () => {} },
  parameters: { layout: "centered" },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithLabel: Story = {
  render: () => {
    const [on, setOn] = createSignal(true);
    return (
      <div class="w-72">
        <Toggle
          checked={on()}
          onChange={setOn}
          label="Show in tray"
          description="Enable Quick Shorten from the system tray"
        />
      </div>
    );
  },
};

export const Bare: Story = {
  render: () => {
    const [on, setOn] = createSignal(false);
    return <Toggle checked={on()} onChange={setOn} />;
  },
};
