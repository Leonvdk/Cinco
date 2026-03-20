"use client";

import { api } from "@/../convex/_generated/api";
import type { Id } from "@/../convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import type { Contact } from "../types";

export function useContacts() {
	const rawContacts = useQuery(api.contacts.list);
	const addMutation = useMutation(api.contacts.add);
	const updateMutation = useMutation(api.contacts.update);
	const removeMutation = useMutation(api.contacts.remove);

	// Normalise Convex documents to the local Contact shape
	const contacts: Contact[] = (rawContacts ?? []).map((c) => ({
		id: c._id,
		name: c.name,
		telegramUsername: c.telegramUsername,
		notes: c.notes,
	}));

	const mounted = rawContacts !== undefined;

	const addContact = useCallback(
		async (data: Omit<Contact, "id">) => {
			const id = await addMutation(data);
			return { ...data, id: id as string } satisfies Contact;
		},
		[addMutation],
	);

	const updateContact = useCallback(
		(id: string, updates: Partial<Omit<Contact, "id">>) => {
			updateMutation({ id: id as Id<"contacts">, ...updates });
		},
		[updateMutation],
	);

	const deleteContact = useCallback(
		(id: string) => {
			removeMutation({ id: id as Id<"contacts"> });
		},
		[removeMutation],
	);

	return { contacts, addContact, updateContact, deleteContact, mounted };
}
