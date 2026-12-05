import { CreateLinkForm } from "@/components/dashboard/CreateLinkForm";

export default function NewLinkPage() {
  return (
    <div className="flex flex-col min-h-full">
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-4 sm:px-6 min-h-[56px] py-2">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
            Create link
          </h1>
          <span className="font-mono text-[12px] text-text-secondary">
            /new
          </span>
        </div>
      </div>
      <div className="w-full max-w-[680px] mx-auto p-4 sm:p-6">
        <div className="rounded-[12px] border border-app-border bg-app-surface p-5 sm:p-6">
          <CreateLinkForm />
        </div>
      </div>
    </div>
  );
}
