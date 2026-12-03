import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { INITIAL_LINKS, INITIAL_PROFILES } from "./mock-data";
import { actions, activeProfile, findLinkByCode, state } from "./store";

describe("store", () => {
  it("adds a link to the top and finds it by code", () => {
    const link = { ...INITIAL_LINKS[0], id: "lnk-test", code: "test-code" };
    actions.addLink(link);
    flush();
    expect(state.links[0].code).toBe("test-code");
    expect(findLinkByCode("test-code")?.id).toBe("lnk-test");
  });

  it("deletes a link by id", () => {
    const before = state.links.length;
    actions.deleteLink("lnk-test");
    flush();
    expect(state.links).toHaveLength(before - 1);
    expect(findLinkByCode("test-code")).toBeUndefined();
  });

  it("creates and revokes tokens", () => {
    const token = { ...state.tokens[0], id: "tok-test", name: "ci" };
    actions.createToken(token);
    flush();
    expect(state.tokens[0].id).toBe("tok-test");
    actions.revokeToken("tok-test");
    flush();
    expect(state.tokens.some((t) => t.id === "tok-test")).toBe(false);
  });

  it("toggles a user's active flag", () => {
    const user = state.users[0];
    const was = user.active;
    actions.toggleUserActive(user.id);
    flush();
    expect(state.users[0].active).toBe(!was);
    actions.toggleUserActive(user.id);
    flush();
    expect(state.users[0].active).toBe(was);
  });

  it("marks the app offline when switching to an unhealthy profile", () => {
    const unhealthy = INITIAL_PROFILES.find((p) => !p.healthy);
    const healthy = INITIAL_PROFILES.find((p) => p.healthy);
    if (!unhealthy || !healthy)
      throw new Error("mock data needs a healthy and an unhealthy profile");

    actions.selectProfile(unhealthy.id);
    flush();
    expect(activeProfile().id).toBe(unhealthy.id);
    expect(state.offline).toBe(true);

    actions.selectProfile(healthy.id);
    flush();
    expect(state.offline).toBe(false);
  });

  it("keeps exactly one default profile", () => {
    const target = state.profiles[state.profiles.length - 1];
    actions.setDefaultProfile(target.id);
    flush();
    const defaults = state.profiles.filter((p) => p.isDefault);
    expect(defaults.map((p) => p.id)).toEqual([target.id]);
  });

  it("signs out and back in", () => {
    actions.signOut();
    flush();
    expect(state.signedIn).toBe(false);
    actions.signIn("API token");
    flush();
    expect(state.signedIn).toBe(true);
    expect(state.authMethod).toBe("API token");
  });

  it("opens the create modal with a prefilled URL and closes it", () => {
    actions.openCreateModal("https://example.com");
    flush();
    expect(state.createModal).toEqual({ open: true, initialUrl: "https://example.com" });
    actions.closeCreateModal();
    flush();
    expect(state.createModal.open).toBe(false);
  });
});
