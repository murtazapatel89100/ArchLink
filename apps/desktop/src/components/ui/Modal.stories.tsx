import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "./Button";
import { Modal } from "./Modal";

const meta = {
  title: "UI/Modal",
  component: Modal,
  args: { open: true, onClose: () => {}, children: null },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  render: () => {
    const [open, setOpen] = createSignal(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          open={open()}
          onClose={() => setOpen(false)}
          title="Create short link"
          subtitle="Creating on go.example.com"
        >
          <p class="text-[13px] text-text-secondary">
            Modal body content. Press Esc or click the backdrop to close.
          </p>
        </Modal>
      </>
    );
  },
};

export const WithoutHeader: Story = {
  render: () => {
    const [open, setOpen] = createSignal(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal open={open()} onClose={() => setOpen(false)}>
          <p class="text-[13px] text-text-secondary">A modal without a title bar.</p>
        </Modal>
      </>
    );
  },
};
