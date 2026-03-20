"use client";

import { api } from "@/../convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import type { BookmarkedPlace, Place } from "../types";

export function useBookmarks() {
	const rawBookmarks = useQuery(api.bookmarks.list);
	const addMutation = useMutation(api.bookmarks.add);
	const removeMutation = useMutation(api.bookmarks.remove);

	const bookmarks: BookmarkedPlace[] = (rawBookmarks ?? []).map((b) => ({
		placeId: b.placeId,
		name: b.name,
		address: b.address,
		rating: b.rating,
		totalReviews: b.totalReviews,
		bookmarkedAt: b.bookmarkedAt,
	}));

	const mounted = rawBookmarks !== undefined;

	const addBookmark = useCallback(
		(place: Place) => {
			addMutation({
				placeId: place.placeId,
				name: place.name,
				address: place.address,
				rating: place.rating,
				totalReviews: place.totalReviews,
			});
		},
		[addMutation],
	);

	const removeBookmark = useCallback(
		(placeId: string) => {
			removeMutation({ placeId });
		},
		[removeMutation],
	);

	const isBookmarked = useCallback(
		(placeId: string) => bookmarks.some((b) => b.placeId === placeId),
		[bookmarks],
	);

	return { bookmarks, addBookmark, removeBookmark, isBookmarked, mounted };
}
