"use client";

import { useCallback, useEffect, useState } from "react";

export function useLocalStorage<T>(key: string, initialValue: T) {
	const [storedValue, setStoredValue] = useState<T>(initialValue);
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		try {
			const item = window.localStorage.getItem(key);
			if (item) setStoredValue(JSON.parse(item));
		} catch {
			/* localStorage unavailable */
		}
		setMounted(true);
	}, [key]);

	const setValue = useCallback(
		(value: T | ((val: T) => T)) => {
			setStoredValue((prev) => {
				const valueToStore = value instanceof Function ? value(prev) : value;
				try {
					window.localStorage.setItem(key, JSON.stringify(valueToStore));
				} catch {
					/* quota exceeded */
				}
				return valueToStore;
			});
		},
		[key],
	);

	return [storedValue, setValue, mounted] as const;
}
