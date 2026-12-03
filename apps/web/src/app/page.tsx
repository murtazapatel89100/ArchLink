import Image from "next/image";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <Image src="/logo-tile.png" alt="" width={72} height={72} priority />
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">
          Arch
          <span className="bg-linear-to-r from-[var(--brand-from)] to-[var(--brand-to)] bg-clip-text text-transparent">
            Link
          </span>
        </h1>
        <p className="mt-3 text-text-secondary">Short links, clear signals.</p>
      </div>
      <p className="max-w-md text-sm text-text-secondary">
        The web dashboard is under construction. Meanwhile, see the project on{" "}
        <a
          className="text-accent underline-offset-4 hover:underline"
          href="https://github.com/murtazapatel89100/ArchLink"
        >
          GitHub
        </a>
        .
      </p>
    </main>
  );
}
