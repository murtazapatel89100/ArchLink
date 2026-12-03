import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { DomainBadge } from "./DomainBadge";

const DOMAINS = [
  "direct",
  "github.com",
  "news.ycombinator.com",
  "twitter.com",
  "linkedin.com",
  "speakerdeck.com",
  "drive.google.com",
  "example.com",
  "archsuite.dev",
  "crates.io",
  "unknown-site.org",
];

const meta = {
  title: "UI/DomainBadge",
  component: DomainBadge,
  args: { domain: "github.com" },
  parameters: { layout: "centered" },
} satisfies Meta<typeof DomainBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AllDomains: Story = {
  render: () => (
    <div class="flex flex-col gap-2 text-[13px]">
      <For each={DOMAINS}>
        {(domain) => (
          <div class="flex items-center gap-2">
            <DomainBadge domain={domain} />
            <span class="font-mono text-text-secondary">{domain}</span>
          </div>
        )}
      </For>
    </div>
  ),
};
