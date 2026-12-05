export const site = {
  name: "ArchLink",
  tagline: "Short links, clear signals.",
  description:
    "Self-hosted URL shortener with click analytics — part of the Arch suite.",
  url: "https://archlink.murtazapatel.dev",
  /** Host that short links are served from (mock until the API is deployed). */
  shortHost: "l.murtazapatel.dev",
  github: "https://github.com/murtazapatel89100/ArchLink",
  releases: "https://github.com/murtazapatel89100/ArchLink/releases",
  /** Guest links expire after this many days. */
  guestLinkTtlDays: 7,
} as const;
