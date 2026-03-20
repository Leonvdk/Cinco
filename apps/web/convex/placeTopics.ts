import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const topicValidator = v.object({
	id: v.string(),
	label: v.string(),
	source: v.union(v.literal("extracted"), v.literal("custom")),
});

export const get = query({
	args: { placeId: v.string() },
	handler: async (ctx, { placeId }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return [];
		const entry = await ctx.db
			.query("placeTopics")
			.withIndex("by_user_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
			.first();
		return entry?.topics ?? [];
	},
});

export const save = mutation({
	args: {
		placeId: v.string(),
		topics: v.array(topicValidator),
	},
	handler: async (ctx, { placeId, topics }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		const existing = await ctx.db
			.query("placeTopics")
			.withIndex("by_user_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
			.first();
		if (existing) {
			await ctx.db.patch(existing._id, { topics, updatedAt: Date.now() });
		} else {
			await ctx.db.insert("placeTopics", { userId, placeId, topics, updatedAt: Date.now() });
		}
	},
});

// Merge new topics into existing, de-duping by label (case-insensitive)
export const merge = mutation({
	args: {
		placeId: v.string(),
		newTopics: v.array(topicValidator),
	},
	handler: async (ctx, { placeId, newTopics }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		const existing = await ctx.db
			.query("placeTopics")
			.withIndex("by_user_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
			.first();

		const existingTopics = existing?.topics ?? [];
		const existingLabels = new Set(existingTopics.map((t) => t.label.toLowerCase()));
		const merged = [
			...existingTopics,
			...newTopics.filter((t) => !existingLabels.has(t.label.toLowerCase())),
		];

		if (existing) {
			await ctx.db.patch(existing._id, { topics: merged, updatedAt: Date.now() });
		} else {
			await ctx.db.insert("placeTopics", {
				userId,
				placeId,
				topics: merged,
				updatedAt: Date.now(),
			});
		}
		return merged;
	},
});
