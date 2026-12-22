import createFetchClient, { type ClientOptions } from "openapi-fetch";
import type { components, paths } from "./schema";

export type { components, paths };
export type Schemas = components["schemas"];

export type LinkOut = Schemas["LinkOut"];
export type LinkPage = Schemas["LinkPage"];
export type LinkStats = Schemas["LinkStats"];
export type StatsOverview = Schemas["StatsOverview"];
export type GuestLinkOut = Schemas["GuestLinkOut"];
export type TokenOut = Schemas["TokenOut"];
export type TokenCreated = Schemas["TokenCreated"];
export type UserOut = Schemas["UserOut"];
export type AuthInfo = Schemas["AuthInfo"];
export type Features = Schemas["Features"];
export type ApiErrorBody = Schemas["ErrorResponse"];

export interface ArchLinkClientOptions extends ClientOptions {
  /** API base URL, e.g. https://archlink.murtazapatel.dev */
  baseUrl: string;
  /** Admin key, API token (alk_) or session token (als_). Omit for public endpoints. */
  credential?: string;
}

/** Create a typed client. Every path, parameter and response is checked against the API schema. */
export function createArchLinkClient({ credential, headers, ...options }: ArchLinkClientOptions) {
  return createFetchClient<paths>({
    ...options,
    headers: {
      ...(credential ? { Authorization: `Bearer ${credential}` } : {}),
      ...(headers as Record<string, string> | undefined),
    },
  });
}

export type ArchLinkClient = ReturnType<typeof createArchLinkClient>;
