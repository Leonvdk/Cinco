"use client";

import { useCallback } from "react";
import type { Contact } from "../types";
import { useLocalStorage } from "./use-local-storage";

const STORAGE_KEY = "happy-critics-contacts";

export function useContacts() {
	const [contacts, setContacts, mounted] = useLocalStorage<Contact[]>(STORAGE_KEY, []);

	const addContact = useCallback(
		(data: Omit<Contact, "id">) => {
			const contact: Contact = { ...data, id: `contact-${Date.now()}` };
			setContacts((prev) => [...prev, contact]);
			return contact;
		},
		[setContacts],
	);

	const updateContact = useCallback(
		(id: string, updates: Partial<Omit<Contact, "id">>) => {
			setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
		},
		[setContacts],
	);

	const deleteContact = useCallback(
		(id: string) => {
			setContacts((prev) => prev.filter((c) => c.id !== id));
		},
		[setContacts],
	);

	return { contacts, addContact, updateContact, deleteContact, mounted };
}
