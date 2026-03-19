"use client";

import { useCallback } from "react";
import type { GenerationSession } from "../types";
import { useLocalStorage } from "./use-local-storage";

const STORAGE_KEY = "happy-critics-history";
const MAX_SESSIONS = 20;

export function useGenerationHistory() {
	const [sessions, setSessions, mounted] = useLocalStorage<GenerationSession[]>(STORAGE_KEY, []);

	const saveSession = useCallback(
		(session: Omit<GenerationSession, "id" | "createdAt">) => {
			const newSession: GenerationSession = {
				...session,
				id: `session-${Date.now()}`,
				createdAt: Date.now(),
			};
			setSessions((prev) => [newSession, ...prev].slice(0, MAX_SESSIONS));
			return newSession;
		},
		[setSessions],
	);

	const deleteSession = useCallback(
		(id: string) => {
			setSessions((prev) => prev.filter((s) => s.id !== id));
		},
		[setSessions],
	);

	const getSessionForPlace = useCallback(
		(placeId: string) => {
			return sessions.find((s) => s.placeId === placeId);
		},
		[sessions],
	);

	return { sessions, saveSession, deleteSession, getSessionForPlace, mounted };
}
