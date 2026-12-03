import { Check, Copy, Download, ExternalLink } from "lucide-solid";
import { createMemo, createSignal, For, Index, Show } from "solid-js";
import { Button } from "./Button";

const SIZE = 21;

// Deterministic QR-like 21×21 matrix derived from the URL. Placeholder until a real QR encoder
// (e.g. the `qrcode` crate via archlink-core) is wired in.
function buildMatrix(shortUrl: string): boolean[][] {
  const hash = Array.from(shortUrl).reduce(
    (acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 7),
    137,
  );
  const isFinder = (r: number, c: number) => {
    const inTL = r < 7 && c < 7;
    const inTR = r < 7 && c >= SIZE - 7;
    const inBL = r >= SIZE - 7 && c < 7;
    if (!inTL && !inTR && !inBL) return null;
    const lr = inBL ? r - (SIZE - 7) : r;
    const lc = inTR ? c - (SIZE - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    return lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
  };

  const cells: boolean[][] = [];
  for (let r = 0; r < SIZE; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < SIZE; c++) {
      const f = isFinder(r, c);
      if (f !== null) row.push(f);
      else if ((r === 6 || c === 6) && (r + c) % 2 === 0) row.push(true);
      else row.push(((r * 31 + c * 17 + hash) ^ (r * c + hash)) % 11 < 5);
    }
    cells.push(row);
  }
  return cells;
}

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}

export interface QrCodeCardProps {
  shortUrl: string;
  onCopy?: () => void;
  onOpen?: () => void;
  compact?: boolean;
}

export function QrCodeCard(props: QrCodeCardProps) {
  const [copied, setCopied] = createSignal(false);
  const cells = createMemo(() => buildMatrix(props.shortUrl));
  const fileBase = () => `archlink-${props.shortUrl.split("/").pop() || "qr"}`;

  const downloadSvg = () => {
    const rects: string[] = [];
    cells().forEach((row, r) => {
      row.forEach((on, c) => {
        if (on)
          rects.push(
            `<rect x="${c + 2}" y="${r + 2}" width="1" height="1" rx="0.2" fill="#0B0F14"/>`,
          );
      });
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 25" width="500" height="500"><rect width="25" height="25" rx="2" fill="#FFFFFF"/>${rects.join("")}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    download(url, `${fileBase()}.svg`);
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 500;
    canvas.height = 500;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 500, 500);
    ctx.fillStyle = "#0B0F14";
    const cellPx = 20;
    cells().forEach((row, r) => {
      row.forEach((on, c) => {
        if (on) ctx.fillRect((c + 2) * cellPx, (r + 2) * cellPx, cellPx, cellPx);
      });
    });
    download(canvas.toDataURL("image/png"), `${fileBase()}.png`);
  };

  return (
    <div class="flex flex-col items-center rounded-[12px] border border-app-border bg-app-surface-secondary/50 p-4">
      <div class="rounded-[10px] bg-white p-2.5 shadow-sm border border-black/10">
        <svg
          viewBox="0 0 25 25"
          class={props.compact ? "h-28 w-28" : "h-36 w-36"}
          role="img"
          aria-label={`QR code for ${props.shortUrl}`}
        >
          <rect width="25" height="25" fill="#FFFFFF" />
          <Index each={cells()}>
            {(row, r) => (
              <For each={row()}>
                {(on, c) => (
                  <Show when={on}>
                    <rect
                      x={c() + 2}
                      y={r + 2}
                      width="0.92"
                      height="0.92"
                      rx="0.18"
                      fill="#0B0F14"
                    />
                  </Show>
                )}
              </For>
            )}
          </Index>
        </svg>
      </div>
      <div class="mt-3 font-mono text-[12px] text-accent">{props.shortUrl}</div>
      <div class="mt-3 flex flex-wrap items-center justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Download size={13} />}
          onClick={downloadPng}
        >
          Download PNG
        </Button>
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Download size={13} />}
          onClick={downloadSvg}
        >
          Download SVG
        </Button>
        <Show when={props.onCopy}>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={
              <Show when={copied()} fallback={<Copy size={13} />}>
                <Check size={13} class="text-success" />
              </Show>
            }
            onClick={() => {
              props.onCopy?.();
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
          >
            {copied() ? "Copied" : "Copy"}
          </Button>
        </Show>
        <Show when={props.onOpen}>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<ExternalLink size={13} />}
            onClick={() => props.onOpen?.()}
          >
            Open
          </Button>
        </Show>
      </div>
    </div>
  );
}
