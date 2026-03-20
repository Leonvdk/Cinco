import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return [];
		return ctx.db
			.query("contacts")
			.withIndex("by_user", (q) => q.eq("userId", userId))
			.collect();
	},
});

export const add = mutation({
	args: {
		name: v.string(),
		telegramUsername: v.string(),
		notes: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		return ctx.db.insert("contacts", { userId, ...args });
	},
});

export const update = mutation({
	args: {
		id: v.id("contacts"),
		name: v.optional(v.string()),
		telegramUsername: v.optional(v.string()),
		notes: v.optional(v.string()),
	},
	handler: async (ctx, { id, ...updates }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		const contact = await ctx.db.get(id);
		if (!contact || contact.userId !== userId) throw new Error("Not found");
		await ctx.db.patch(id, updates);
	},
});

export const remove = mutation({
	args: { id: v.id("contacts") },
	handler: async (ctx, { id }) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) throw new Error("Not authenticated");
		const contact = await ctx.db.get(id);
		if (!contact || contact.userId !== userId) throw new Error("Not found");
		await ctx.db.delete(id);
	},
});
