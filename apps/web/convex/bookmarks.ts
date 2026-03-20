import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return [];
		return ctx.db
			.query("bookmarks")
			.withIndex("by_user", (q) => q.eq("userId", userId))
			.order("desc")
			.collect();
	},
});

export const isBookmarked = query({
	args: { placeId: v.string() },
	handler: async (ctx, { placeId }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return false;
		const entry = await ctx.db
			.query("bookmarks")
			.withIndex("by_user_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
			.first();
		return entry !== null;
	},
});

export const add = mutation({
	args: {
		placeId: v.string(),
		name: v.string(),
		address: v.string(),
		rating: v.optional(v.number()),
		totalReviews: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		// Idempotent — no duplicates
		const existing = await ctx.db
			.query("bookmarks")
			.withIndex("by_user_place", (q) => q.eq("userId", userId).eq("placeId", args.placeId))
			.first();
		if (existing) return existing._id;
		return ctx.db.insert("bookmarks", { userId, ...args, bookmarkedAt: Date.now() });
	},
});

export const remove = mutation({
	args: { placeId: v.string() },
	handler: async (ctx, { placeId }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		const entry = await ctx.db
			.query("bookmarks")
			.withIndex("by_user_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
			.first();
		if (entry) await ctx.db.delete(entry._id);
	},
});
