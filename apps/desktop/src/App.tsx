import type { RouteSectionProps } from "@solidjs/router";
import { onCleanup, onMount } from "solid-js";
import { CreateLinkForm } from "@/components/links/CreateLinkForm";
import { CommandPalette, OfflineBanner, TitleBar, ToastViewport } from "@/components/shell";
import { Modal } from "@/components/ui";
import { installShortcuts } from "@/lib/shortcuts";
import { actions, activeProfile, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

// Placeholder for the real clipboard read (tauri-plugin-clipboard-manager) once wired.
const DEMO_CLIPBOARD_URL = "https://github.com/murtazapatel89100/ArchCalc/releases";

/** Root layout: the frameless window chrome plus app-wide overlays. Routes render inside. */
export default function App(props: RouteSectionProps) {
  onMount(() => {
    const dispose = installShortcuts({
      toggleCommandPalette: () => actions.setCommandOpen((open) => !open),
      quickShorten: () => {
        actions.openCreateModal(DEMO_CLIPBOARD_URL);
        pushToast("Clipboard URL loaded into Quick Shorten", "info");
      },
      newLink: () => {
        if (state.signedIn) actions.openCreateModal();
      },
    });
    onCleanup(dispose);
  });

  return (
    <div class="flex h-screen w-full flex-col overflow-hidden bg-app-bg text-text-primary">
      <TitleBar onOpenCommandPalette={() => actions.setCommandOpen(true)} />
      <OfflineBanner />
      <div class="flex min-h-0 flex-1">{props.children}</div>

      <Modal
        open={state.createModal.open}
        onClose={() => actions.closeCreateModal()}
        title="Create short link"
        subtitle={`Creating on ${activeProfile().host}`}
        maxWidth="max-w-[520px]"
      >
        <CreateLinkForm
          inModal
          initialUrl={state.createModal.initialUrl}
          onDone={() => actions.closeCreateModal()}
        />
      </Modal>

      <CommandPalette
        open={state.commandOpen}
        onClose={() => actions.setCommandOpen(false)}
        onCreateLink={(url) => actions.openCreateModal(url ?? "")}
      />
      <ToastViewport />
    </div>
  );
}
