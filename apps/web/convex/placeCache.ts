import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// 24 hours TTL — shared cache across all users to minimise Google API calls
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const placeReviewValidator = v.object({
	author: v.string(),
	rating: v.number(),
	text: v.string(),
	time: v.string(),
	date: v.optional(v.string()),
	profilePhotoUrl: v.optional(v.string()),
});

export const get = query({
	args: { placeId: v.string() },
	handler: async (ctx, { placeId }) => {
		const entry = await ctx.db
			.query("placeCache")
			.withIndex("by_place_id", (q) => q.eq("placeId", placeId))
			.first();
		if (!entry) return null;
		// Treat stale entries as a miss so callers refetch from Google
		if (Date.now() - entry.cachedAt > CACHE_TTL_MS) return null;
		return entry;
	},
});

export const upsert = mutation({
	args: {
		placeId: v.string(),
		name: v.string(),
		address: v.string(),
		rating: v.optional(v.number()),
		totalReviews: v.optional(v.number()),
		types: v.optional(v.array(v.string())),
		reviews: v.array(placeReviewValidator),
		website: v.optional(v.string()),
		phone: v.optional(v.string()),
		googleMapsUri: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("placeCache")
			.withIndex("by_place_id", (q) => q.eq("placeId", args.placeId))
			.first();
		const data = { ...args, cachedAt: Date.now() };
		if (existing) {
			await ctx.db.patch(existing._id, data);
		} else {
			await ctx.db.insert("placeCache", data);
		}
	},
});
