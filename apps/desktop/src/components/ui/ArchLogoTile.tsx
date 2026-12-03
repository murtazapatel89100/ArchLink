import logoTile from "@/assets/logo-tile.png";
import { cn } from "@/lib/cn";

const RADIUS = {
  4: "rounded-[4px]",
  6: "rounded-[6px]",
  8: "rounded-[8px]",
  10: "rounded-[10px]",
} as const;

export interface ArchLogoTileProps {
  size?: 16 | 20 | 24 | 32 | 40;
  radius?: keyof typeof RADIUS;
  class?: string;
}

/** The ArchLink app icon tile (neon links on the dark squircle), from branding/logo. */
export function ArchLogoTile(props: ArchLogoTileProps) {
  const size = () => props.size ?? 24;
  return (
    <img
      src={logoTile}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={size()}
      height={size()}
      style={{ width: `${size()}px`, height: `${size()}px` }}
      class={cn("inline-block shrink-0 select-none", RADIUS[props.radius ?? 6], props.class)}
    />
  );
}
