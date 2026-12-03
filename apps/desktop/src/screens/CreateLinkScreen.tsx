import { CreateLinkForm } from "@/components/links";

export function CreateLinkScreen() {
  return (
    <div class="flex flex-col min-h-full">
      <div class="sticky top-0 z-20 flex items-center justify-between border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-6 min-h-[56px] py-2">
        <div class="flex items-center gap-2.5">
          <h1 class="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
            Create link
          </h1>
          <span class="font-mono text-[12px] text-text-secondary">/new</span>
        </div>
      </div>
      <div class="w-full max-w-[680px] mx-auto p-6">
        <div class="rounded-[12px] border border-app-border bg-app-surface p-6">
          <CreateLinkForm />
        </div>
      </div>
    </div>
  );
}
