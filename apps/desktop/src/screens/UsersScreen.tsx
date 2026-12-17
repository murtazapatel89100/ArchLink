import { For, Show } from "solid-js";
import { Ban, Check, Shield, UserCheck, UserX } from "@/components/icons";
import { Button } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { actions, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

export function UsersScreen() {
  return (
    <div class="flex flex-col min-h-full">
      <div class="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-6 min-h-[56px] py-2">
        <div class="flex items-center gap-2.5">
          <h1 class="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
            Users
          </h1>
          <span class="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent">
            Admin only · Google SSO
          </span>
        </div>
      </div>

      <div class="w-full max-w-[1200px] mx-auto p-6 space-y-5">
        <p class="text-[14px] text-text-secondary">
          Directory of workspace members authenticated via Google OAuth on this ArchLink server.
        </p>

        <div class="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-app-border bg-app-bg/35 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                  <th class="py-3 pl-5 pr-3">User</th>
                  <th class="py-3 px-3">Email</th>
                  <th class="py-3 px-3">Role</th>
                  <th class="py-3 px-3">Last login</th>
                  <th class="py-3 px-3">Links</th>
                  <th class="py-3 px-3">Status</th>
                  <th class="py-3 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-app-border text-[14px]">
                <For each={state.users}>
                  {(u) => (
                    <tr class="hover:bg-app-surface-secondary/50 transition-colors">
                      <td class="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div class="flex items-center gap-3">
                          <span class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary font-mono text-[11px] font-semibold text-accent">
                            {u.initials}
                          </span>
                          <span class="font-medium text-text-primary">{u.name}</span>
                        </div>
                      </td>

                      <td class="py-3.5 px-3 font-mono text-[12px] text-text-secondary whitespace-nowrap">
                        {u.email}
                      </td>

                      {/* Role pill: Admin accent / Member gray */}
                      <td class="py-3.5 px-3 whitespace-nowrap">
                        <Show
                          when={u.role === "Admin"}
                          fallback={
                            <span class="inline-flex items-center rounded-full border border-app-border bg-app-surface-secondary px-2.5 py-0.5 text-[12px] font-medium text-text-secondary">
                              Member
                            </span>
                          }
                        >
                          <span class="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/12 px-2.5 py-0.5 text-[12px] font-medium text-accent">
                            <Shield size={11} strokeWidth={2} />
                            <span>Admin</span>
                          </span>
                        </Show>
                      </td>

                      <td class="py-3.5 px-3 text-[12px] text-text-secondary whitespace-nowrap">
                        {u.lastLogin}
                      </td>

                      <td class="py-3.5 px-3 font-mono text-[13px] text-text-primary tabular-nums whitespace-nowrap">
                        {u.linksCount}
                      </td>

                      <td class="py-3.5 px-3 whitespace-nowrap">
                        <Show
                          when={u.active}
                          fallback={
                            <span class="inline-flex items-center gap-1 rounded-full border border-app-border bg-app-surface-secondary px-2 py-0.5 text-[12px] font-medium text-text-secondary">
                              <Ban size={11} strokeWidth={1.75} />
                              <span>Disabled</span>
                            </span>
                          }
                        >
                          <span class="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/12 px-2 py-0.5 text-[12px] font-medium text-success">
                            <Check size={11} strokeWidth={2.2} />
                            <span>Active</span>
                          </span>
                        </Show>
                      </td>

                      <td class="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant={u.active ? "secondary" : "ghost"}
                          disabled={u.role === "Admin"}
                          leftIcon={
                            <Show
                              when={u.active}
                              fallback={<UserCheck size={13} strokeWidth={1.5} />}
                            >
                              <UserX size={13} strokeWidth={1.5} />
                            </Show>
                          }
                          onClick={() => {
                            const wasActive = u.active;
                            actions
                              .setUserActiveAsync(u.id, !wasActive)
                              .then(() =>
                                pushToast(
                                  `${wasActive ? "Disabled" : "Enabled"} ${u.email}`,
                                  "info",
                                ),
                              )
                              .catch((err) => pushToast(errorMessage(err), "error"));
                          }}
                        >
                          {u.active ? "Disable" : "Enable"}
                        </Button>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UsersScreen;
