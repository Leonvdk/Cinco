"use client";

import { useCallback } from "react";
import type { SavedTopicEntry, Topic } from "../types";
import { useLocalStorage } from "./use-local-storage";

const STORAGE_KEY = "cinco-place-topics";

export function usePlaceTopics() {
	const [topicMap, setTopicMap, mounted] = useLocalStorage<
		Record<string, SavedTopicEntry>
	>(STORAGE_KEY, {});

	const getTopicsForPlace = useCallback(
		(placeId: string): Topic[] => {
			return topicMap[placeId]?.topics || [];
		},
		[topicMap],
	);

	const saveTopicsForPlace = useCallback(
		(placeId: string, topics: Topic[]) => {
			setTopicMap((prev) => ({
				...prev,
				[placeId]: {
					placeId,
					topics,
					updatedAt: Date.now(),
				},
			}));
		},
		[setTopicMap],
	);

	const mergeTopicsForPlace = useCallback(
		(placeId: string, newTopics: Topic[]): Topic[] => {
			const existing = topicMap[placeId]?.topics || [];
			const existingLabels = new Set(
				existing.map((t) => t.label.toLowerCase()),
			);

			const merged = [
				...existing,
				...newTopics.filter(
					(t) => !existingLabels.has(t.label.toLowerCase()),
				),
			];

			setTopicMap((prev) => ({
				...prev,
				[placeId]: {
					placeId,
					topics: merged,
					updatedAt: Date.now(),
				},
			}));

			return merged;
		},
		[topicMap, setTopicMap],
	);

	return { getTopicsForPlace, saveTopicsForPlace, mergeTopicsForPlace, mounted };
}
