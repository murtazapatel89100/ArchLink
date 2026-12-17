"use client";

import { useMemo, useState } from "react";
import { encode } from "uqr";
import { Check, Copy, Download, ExternalLink } from "@/components/icons";
import { Button } from "./Button";

const MARGIN = 2;

/** Accepts a full short URL; one without a scheme is encoded as https://. */
const absolute = (url: string) =>
  /^https?:\/\//.test(url) ? url : `https://${url}`;
const display = (url: string) => url.replace(/^https?:\/\//, "");

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}

export function QrCodeCard({
  shortUrl,
  onCopy,
  onOpen,
  compact,
}: {
  shortUrl: string;
  onCopy?: () => void;
  onOpen?: () => void;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const cells = useMemo(
    () => encode(absolute(shortUrl), { ecc: "M", border: 0 }).data,
    [shortUrl],
  );
  const box = cells.length + MARGIN * 2;
  const fileBase = `archlink-${shortUrl.split("/").pop() || "qr"}`;

  const downloadSvg = () => {
    const rects: string[] = [];
    cells.forEach((row, r) => {
      row.forEach((on, c) => {
        if (on)
          rects.push(
            `<rect x="${c + MARGIN}" y="${r + MARGIN}" width="1" height="1" fill="#0B0F14"/>`,
          );
      });
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="500" height="500" shape-rendering="crispEdges"><rect width="${box}" height="${box}" fill="#FFFFFF"/>${rects.join("")}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    download(url, `${fileBase}.svg`);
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
    const unit = 500 / box;
    cells.forEach((row, r) => {
      row.forEach((on, c) => {
        if (on)
          ctx.fillRect(
            Math.floor((c + MARGIN) * unit),
            Math.floor((r + MARGIN) * unit),
            Math.ceil(unit),
            Math.ceil(unit),
          );
      });
    });
    download(canvas.toDataURL("image/png"), `${fileBase}.png`);
  };

  return (
    <div className="flex flex-col items-center rounded-[12px] border border-app-border bg-app-surface-secondary/50 p-4">
      <div className="rounded-[10px] bg-white p-2.5 shadow-sm border border-black/10">
        <svg
          viewBox={`0 0 ${box} ${box}`}
          shapeRendering="crispEdges"
          className={compact ? "h-28 w-28" : "h-36 w-36"}
          role="img"
          aria-label={`QR code for ${display(shortUrl)}`}
        >
          <rect width={box} height={box} fill="#FFFFFF" />
          {cells.flatMap((row, r) =>
            row.map((on, c) =>
              on ? (
                <rect
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed-size grid; position is the identity
                  key={`${r}-${c}`}
                  x={c + MARGIN}
                  y={r + MARGIN}
                  width="1"
                  height="1"
                  fill="#0B0F14"
                />
              ) : null,
            ),
          )}
        </svg>
      </div>
      <div className="mt-3 font-mono text-[12px] text-accent">
        {display(shortUrl)}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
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
        {onCopy && (
          <Button
            size="sm"
            variant="ghost"
            leftIcon={
              copied ? (
                <Check size={13} className="text-success" />
              ) : (
                <Copy size={13} />
              )
            }
            onClick={() => {
              onCopy();
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
        )}
        {onOpen && (
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<ExternalLink size={13} />}
            onClick={onOpen}
          >
            Open
          </Button>
        )}
      </div>
    </div>
  );
}
