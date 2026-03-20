import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const MAX_SESSIONS = 20;

const topicValidator = v.object({
	id: v.string(),
	label: v.string(),
	source: v.union(v.literal("extracted"), v.literal("custom")),
});

const reviewValidator = v.object({
	id: v.string(),
	text: v.string(),
	rating: v.number(),
	persona: v.string(),
	tone: v.string(),
});

const preferencesValidator = v.object({
	tones: v.array(v.string()),
	length: v.union(
		v.literal("short"),
		v.literal("medium"),
		v.literal("detailed"),
		v.literal("variable"),
	),
	languages: v.array(v.object({ language: v.string(), weight: v.number() })),
	emptyReviewPercent: v.number(),
});

export const list = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return [];
		return ctx.db
			.query("generationHistory")
			.withIndex("by_user_created", (q) => q.eq("userId", userId))
			.order("desc")
			.take(MAX_SESSIONS);
	},
});

export const latestForPlace = query({
	args: { placeId: v.string() },
	handler: async (ctx, { placeId }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return null;
		return ctx.db
			.query("generationHistory")
			.withIndex("by_user_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
			.order("desc")
			.first();
	},
});

export const save = mutation({
	args: {
		placeId: v.string(),
		placeName: v.string(),
		topics: v.array(topicValidator),
		reviews: v.array(reviewValidator),
		preferences: preferencesValidator,
	},
	handler: async (ctx, args) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");

		const id = await ctx.db.insert("generationHistory", {
			userId,
			...args,
			createdAt: Date.now(),
		});

		// Enforce MAX_SESSIONS cap — delete oldest entries beyond the limit
		const all = await ctx.db
			.query("generationHistory")
			.withIndex("by_user_created", (q) => q.eq("userId", userId))
			.order("asc")
			.collect();

		if (all.length > MAX_SESSIONS) {
			const toDelete = all.slice(0, all.length - MAX_SESSIONS);
			await Promise.all(toDelete.map((s) => ctx.db.delete(s._id)));
		}

		return id;
	},
});

export const remove = mutation({
	args: { id: v.id("generationHistory") },
	handler: async (ctx, { id }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		const session = await ctx.db.get(id);
		if (!session || session.userId !== userId) throw new Error("Not found");
		await ctx.db.delete(id);
	},
});
