/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { ApiFromModules, FilterApi, FunctionReference } from "convex/server";
import type * as auth from "../auth.js";
import type * as bookmarks from "../bookmarks.js";
import type * as contacts from "../contacts.js";
import type * as generationHistory from "../generationHistory.js";
import type * as http from "../http.js";
import type * as placeCache from "../placeCache.js";
import type * as placeTopics from "../placeTopics.js";
import type * as userSettings from "../userSettings.js";

type Mounts = {
	auth: typeof auth;
	bookmarks: typeof bookmarks;
	contacts: typeof contacts;
	generationHistory: typeof generationHistory;
	http: typeof http;
	placeCache: typeof placeCache;
	placeTopics: typeof placeTopics;
	userSettings: typeof userSettings;
};
// For now, define the full API and filter into public/internal.
declare const fullApi: ApiFromModules<Mounts>;

export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;
export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;
