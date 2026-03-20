"use client";

import { api } from "@/../convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import type { Topic } from "../types";

/**
 * Per-place topics hook — queries Convex for topics belonging to `placeId`.
 * Replaces the old localStorage-based map approach.
 */
export function usePlaceTopics(placeId: string) {
	const rawTopics = useQuery(api.placeTopics.get, { placeId });
	const saveMutation = useMutation(api.placeTopics.save);
	const mergeMutation = useMutation(api.placeTopics.merge);

	const topics: Topic[] = rawTopics ?? [];
	const mounted = rawTopics !== undefined;

	const saveTopics = useCallback(
		(nextTopics: Topic[]) => {
			saveMutation({ placeId, topics: nextTopics });
		},
		[placeId, saveMutation],
	);

	const mergeTopics = useCallback(
		async (newTopics: Topic[]): Promise<Topic[]> => {
			return (await mergeMutation({ placeId, newTopics })) ?? [];
		},
		[placeId, mergeMutation],
	);

	return { topics, saveTopics, mergeTopics, mounted };
}
