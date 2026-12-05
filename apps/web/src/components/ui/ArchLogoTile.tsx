import Image from "next/image";
import { cn } from "@/lib/cn";

const RADIUS = {
  4: "rounded-[4px]",
  6: "rounded-[6px]",
  8: "rounded-[8px]",
  10: "rounded-[10px]",
} as const;

export interface ArchLogoTileProps {
  size?: 16 | 20 | 24 | 32 | 40 | 48 | 64;
  radius?: keyof typeof RADIUS;
  className?: string;
}

/** The ArchLink app icon tile (from branding/logo). */
export function ArchLogoTile({
  size = 24,
  radius = 6,
  className,
}: ArchLogoTileProps) {
  return (
    <Image
      src="/logo-tile.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      className={cn(
        "inline-block shrink-0 select-none",
        RADIUS[radius],
        className,
      )}
    />
  );
}
