"use client";

import { useCallback } from "react";
import type { BookmarkedPlace, Place } from "../types";
import { useLocalStorage } from "./use-local-storage";

const STORAGE_KEY = "happy-critics-bookmarks";

export function useBookmarks() {
	const [bookmarks, setBookmarks, mounted] = useLocalStorage<BookmarkedPlace[]>(STORAGE_KEY, []);

	const addBookmark = useCallback(
		(place: Place) => {
			setBookmarks((prev) => {
				if (prev.some((b) => b.placeId === place.placeId)) return prev;
				return [
					...prev,
					{
						placeId: place.placeId,
						name: place.name,
						address: place.address,
						rating: place.rating,
						totalReviews: place.totalReviews,
						bookmarkedAt: Date.now(),
					},
				];
			});
		},
		[setBookmarks],
	);

	const removeBookmark = useCallback(
		(placeId: string) => {
			setBookmarks((prev) => prev.filter((b) => b.placeId !== placeId));
		},
		[setBookmarks],
	);

	const isBookmarked = useCallback(
		(placeId: string) => {
			return bookmarks.some((b) => b.placeId === placeId);
		},
		[bookmarks],
	);

	return { bookmarks, addBookmark, removeBookmark, isBookmarked, mounted };
}
