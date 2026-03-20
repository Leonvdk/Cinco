import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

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

const languageWeightValidator = v.object({
	language: v.string(),
	weight: v.number(),
});

const preferencesValidator = v.object({
	tones: v.array(v.string()),
	length: v.union(
		v.literal("short"),
		v.literal("medium"),
		v.literal("detailed"),
		v.literal("variable"),
	),
	languages: v.array(languageWeightValidator),
	emptyReviewPercent: v.number(),
});

const placeReviewValidator = v.object({
	author: v.string(),
	rating: v.number(),
	text: v.string(),
	time: v.string(),
	date: v.optional(v.string()),
	profilePhotoUrl: v.optional(v.string()),
});

export default defineSchema({
	...authTables,

	// Telegram contacts for outreach routing
	contacts: defineTable({
		userId: v.id("users"),
		name: v.string(),
		telegramUsername: v.string(),
		notes: v.optional(v.string()),
	}).index("by_user", ["userId"]),

	// Bookmarked businesses
	bookmarks: defineTable({
		userId: v.id("users"),
		placeId: v.string(),
		name: v.string(),
		address: v.string(),
		rating: v.optional(v.number()),
		totalReviews: v.optional(v.number()),
		bookmarkedAt: v.number(),
	})
		.index("by_user", ["userId"])
		.index("by_user_place", ["userId", "placeId"]),

	// Topics saved per business per user
	placeTopics: defineTable({
		userId: v.id("users"),
		placeId: v.string(),
		topics: v.array(topicValidator),
		updatedAt: v.number(),
	}).index("by_user_place", ["userId", "placeId"]),

	// Generation session history (max 20 per user, enforced in mutation)
	generationHistory: defineTable({
		userId: v.id("users"),
		placeId: v.string(),
		placeName: v.string(),
		topics: v.array(topicValidator),
		reviews: v.array(reviewValidator),
		preferences: preferencesValidator,
		createdAt: v.number(),
	})
		.index("by_user", ["userId"])
		.index("by_user_created", ["userId", "createdAt"])
		.index("by_user_place", ["userId", "placeId"]),

	// Per-user preferences (not API keys — those stay in .env.local)
	userSettings: defineTable({
		userId: v.id("users"),
		defaultReviewCount: v.optional(v.number()),
		autoAnalyze: v.optional(v.boolean()),
	}).index("by_user", ["userId"]),

	// Shared cache of Google Place details to minimise API calls
	// TTL: entries older than 24h are considered stale
	placeCache: defineTable({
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
		cachedAt: v.number(),
	}).index("by_place_id", ["placeId"]),
});
