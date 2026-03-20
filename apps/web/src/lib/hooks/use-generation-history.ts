"use client";

import { api } from "@/../convex/_generated/api";
import type { Id } from "@/../convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import type { GenerationSession } from "../types";

export function useGenerationHistory() {
	const rawSessions = useQuery(api.generationHistory.list);
	const saveMutation = useMutation(api.generationHistory.save);
	const removeMutation = useMutation(api.generationHistory.remove);

	const sessions: GenerationSession[] = (rawSessions ?? []).map((s) => ({
		id: s._id,
		placeId: s.placeId,
		placeName: s.placeName,
		topics: s.topics,
		reviews: s.reviews,
		preferences: s.preferences,
		createdAt: s.createdAt,
	}));

	const mounted = rawSessions !== undefined;

	const saveSession = useCallback(
		async (session: Omit<GenerationSession, "id" | "createdAt">) => {
			const id = await saveMutation(session);
			return {
				...session,
				id: id as string,
				createdAt: Date.now(),
			} satisfies GenerationSession;
		},
		[saveMutation],
	);

	const deleteSession = useCallback(
		(id: string) => {
			removeMutation({ id: id as Id<"generationHistory"> });
		},
		[removeMutation],
	);

	const getSessionForPlace = useCallback(
		(placeId: string) => sessions.find((s) => s.placeId === placeId),
		[sessions],
	);

	return { sessions, saveSession, deleteSession, getSessionForPlace, mounted };
}
