/* eslint-disable */
/**
 * Generated utilities for implementing server-side Convex query and mutation functions.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
	ActionBuilder,
	HttpActionBuilder,
	MutationBuilder,
	QueryBuilder,
	GenericActionCtx,
	GenericMutationCtx,
	GenericQueryCtx,
	AnyComponents,
} from "convex/server";
import type { DataModel } from "./dataModel.js";

/**
 * Define a query in this Convex app's public API.
 *
 * This function is used to define query functions. Example:
 *
 * ```ts
 * export default query({
 *   args: { taskId: v.id("tasks") },
 *   handler: async (ctx, args) => {
 *     return await ctx.db.get(args.taskId);
 *   },
 * });
 * ```
 */
export declare const query: QueryBuilder<DataModel, "public">;

/**
 * Define a query that is only accessible from other Convex functions (not over the HTTP API).
 */
export declare const internalQuery: QueryBuilder<DataModel, "internal">;

/**
 * Define a mutation in this Convex app's public API.
 *
 * This function is used to define mutation functions. Example:
 *
 * ```ts
 * export default mutation({
 *   args: { taskId: v.id("tasks") },
 *   handler: async (ctx, args) => {
 *     await ctx.db.delete(args.taskId);
 *   },
 * });
 * ```
 */
export declare const mutation: MutationBuilder<DataModel, "public">;

/**
 * Define a mutation that is only accessible from other Convex functions.
 */
export declare const internalMutation: MutationBuilder<DataModel, "internal">;

/**
 * Define an action in this Convex app's public API.
 */
export declare const action: ActionBuilder<DataModel, "public">;

/**
 * Define an action that is only accessible from other Convex functions.
 */
export declare const internalAction: ActionBuilder<DataModel, "internal">;

/**
 * Define an HTTP action.
 */
export declare const httpAction: HttpActionBuilder;

/**
 * A set of services provided to Convex query functions.
 */
export type QueryCtx = GenericQueryCtx<DataModel>;

/**
 * A set of services provided to Convex mutation functions.
 */
export type MutationCtx = GenericMutationCtx<DataModel>;

/**
 * A set of services provided to Convex action functions.
 */
export type ActionCtx = GenericActionCtx<DataModel>;
