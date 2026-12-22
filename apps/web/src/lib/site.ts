export const site = {
  name: "ArchLink",
  tagline: "Short links, clear signals.",
  description:
    "Self-hosted URL shortener with click analytics — part of the Arch suite.",
  url: "https://archlink.murtazapatel.dev",
  /** Short-link host of the hosted service, used in marketing copy (the dashboard uses the API's URLs). */
  shortHost: "archlink.murtazapatel.dev",
  github: "https://github.com/murtazapatel89100/ArchLink",
  releases: "https://github.com/murtazapatel89100/ArchLink/releases",
  /** Guest links expire after this many days. */
  guestLinkTtlDays: 7,
} as const;
