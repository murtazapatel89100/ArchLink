export function ScopeChip({ scope }: { scope: string }) {
  return (
    <span className="inline-flex items-center rounded-[6px] border border-app-border bg-app-surface-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-accent">
      {scope}
    </span>
  );
}
