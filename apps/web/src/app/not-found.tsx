import Link from "next/link";
import { ArchLogoTile, buttonClasses } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-24 text-center">
      <ArchLogoTile size={48} radius={10} />
      <div>
        <p className="font-mono text-[13px] text-accent">404</p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-tight">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-2 max-w-sm text-[14px] text-text-secondary">
          The link may be mistyped, or the page has moved.
        </p>
      </div>
      <div className="flex gap-2">
        <Link href="/" className={buttonClasses("primary", "md")}>
          Go home
        </Link>
        <Link href="/docs" className={buttonClasses("secondary", "md")}>
          Read the docs
        </Link>
      </div>
    </main>
  );
}
