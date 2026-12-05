import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import Image from "next/image";
import { site } from "@/lib/site";

/** Shared options for Fumadocs layouts (docs nav, GitHub link). */
export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <Image
            src="/logo-tile.png"
            alt=""
            width={20}
            height={20}
            className="h-5 w-5 rounded-[4px]"
          />
          <span className="font-semibold">{site.name}</span>
        </>
      ),
      url: "/",
    },
    githubUrl: site.github,
    links: [{ text: "Open the app", url: "/dashboard" }],
  };
}
