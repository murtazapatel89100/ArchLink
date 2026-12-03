import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "./Button";
import { ConfirmDialog } from "./ConfirmDialog";

const meta = {
  title: "UI/ConfirmDialog",
  component: ConfirmDialog,
  args: { open: true, onClose: () => {}, onConfirm: () => {}, title: "", description: "" },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  render: () => {
    const [open, setOpen] = createSignal(true);
    return (
      <>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Revoke token
        </Button>
        <ConfirmDialog
          open={open()}
          onClose={() => setOpen(false)}
          onConfirm={() => {}}
          title="Revoke API token?"
          description={`Any scripts or CLI integrations authenticating with "laptop-cli" (alk_Xr4pQ2…) will immediately fail with 401 Unauthorized.`}
          confirmLabel="Revoke token"
        />
      </>
    );
  },
};
