/* eslint-disable */
/**
 * Generated utilities for implementing server-side Convex query and mutation functions.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

"use node";
const {
	actionGeneric,
	httpActionGeneric,
	queryGeneric,
	mutationGeneric,
	internalActionGeneric,
	internalMutationGeneric,
	internalQueryGeneric,
} = require("convex/server");

/**
 * Define a query in this Convex app's public API.
 */
const query = queryGeneric;

/**
 * Define a query that is only accessible from other Convex functions.
 */
const internalQuery = internalQueryGeneric;

/**
 * Define a mutation in this Convex app's public API.
 */
const mutation = mutationGeneric;

/**
 * Define a mutation that is only accessible from other Convex functions.
 */
const internalMutation = internalMutationGeneric;

/**
 * Define an action in this Convex app's public API.
 */
const action = actionGeneric;

/**
 * Define an action that is only accessible from other Convex functions.
 */
const internalAction = internalActionGeneric;

/**
 * Define an HTTP action.
 */
const httpAction = httpActionGeneric;

module.exports = {
	query,
	internalQuery,
	mutation,
	internalMutation,
	action,
	internalAction,
	httpAction,
};
