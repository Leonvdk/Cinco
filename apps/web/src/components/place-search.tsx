"use client";

import { StarRating } from "@/components/ui/star-rating";
import { apiPost } from "@/lib/api";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Loader2, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface Suggestion {
	placeId: string;
	name: string;
	address: string;
	description: string;
}

interface PlaceSearchProps {
	onSelect: (place: Place) => void;
}

export function PlaceSearch({ onSelect }: PlaceSearchProps) {
	const [query, setQuery] = useState("");
	const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
	const [fullResults, setFullResults] = useState<Place[]>([]);
	const [loading, setLoading] = useState(false);
	const [open, setOpen] = useState(false);
	const [highlightIndex, setHighlightIndex] = useState(-1);
	const [mode, setMode] = useState<"autocomplete" | "full">("autocomplete");
	const [error, setError] = useState<string | null>(null);

	const containerRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const abortRef = useRef<AbortController | undefined>(undefined);

	const fetchSuggestions = useCallback(async (input: string) => {
		abortRef.current?.abort();
		const controller = new AbortController();
		abortRef.current = controller;

		setLoading(true);
		setError(null);
		try {
			const data = await apiPost<{ suggestions: Suggestion[] }>("/api/places/autocomplete", {
				input,
			});
			if (controller.signal.aborted) return;
			setSuggestions(data.suggestions || []);
			setFullResults([]);
			setMode("autocomplete");
			setOpen(true);
			setHighlightIndex(-1);
		} catch (err) {
			if (!controller.signal.aborted) {
				setSuggestions([]);
				setError(
					err instanceof Error
						? err.message
						: "Autocomplete request failed — check the browser console for details.",
				);
			}
		} finally {
			if (!controller.signal.aborted) setLoading(false);
		}
	}, []);

	const searchFull = useCallback(async (q: string) => {
		abortRef.current?.abort();
		const controller = new AbortController();
		abortRef.current = controller;

		setLoading(true);
		setError(null);
		try {
			const data = await apiPost<{ places: Place[] }>("/api/places/search", {
				query: q,
			});
			if (controller.signal.aborted) return;
			setFullResults(data.places || []);
			setSuggestions([]);
			setMode("full");
			setOpen(true);
			setHighlightIndex(-1);
		} catch (err) {
			if (!controller.signal.aborted) {
				setFullResults([]);
				setError(
					err instanceof Error
						? err.message
						: "Search request failed — check the browser console for details.",
				);
			}
		} finally {
			if (!controller.signal.aborted) setLoading(false);
		}
	}, []);

	useEffect(() => {
		clearTimeout(debounceRef.current);
		if (query.trim().length < 2) {
			setSuggestions([]);
			setFullResults([]);
			setOpen(false);
			return;
		}
		debounceRef.current = setTimeout(() => fetchSuggestions(query.trim()), 150);
		return () => clearTimeout(debounceRef.current);
	}, [query, fetchSuggestions]);

	useEffect(() => {
		function handleClickOutside(e: MouseEvent) {
			if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		}
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	function handleSelectSuggestion(suggestion: Suggestion) {
		setOpen(false);
		setQuery("");
		onSelect({
			placeId: suggestion.placeId,
			name: suggestion.name,
			address: suggestion.address,
		});
	}

	function handleSelectPlace(place: Place) {
		setOpen(false);
		setQuery("");
		onSelect(place);
	}

	function handleKeyDown(e: React.KeyboardEvent) {
		const totalItems = mode === "autocomplete" ? suggestions.length : fullResults.length;

		if (!open || totalItems === 0) {
			if (e.key === "Enter" && query.trim().length >= 2) {
				e.preventDefault();
				searchFull(query.trim());
			}
			return;
		}
		switch (e.key) {
			case "ArrowDown":
				e.preventDefault();
				setHighlightIndex((i) => (i < totalItems - 1 ? i + 1 : 0));
				break;
			case "ArrowUp":
				e.preventDefault();
				setHighlightIndex((i) => (i > 0 ? i - 1 : totalItems - 1));
				break;
			case "Enter":
				e.preventDefault();
				if (highlightIndex >= 0 && highlightIndex < totalItems) {
					if (mode === "autocomplete") {
						handleSelectSuggestion(suggestions[highlightIndex]);
					} else {
						handleSelectPlace(fullResults[highlightIndex]);
					}
				} else {
					searchFull(query.trim());
				}
				break;
			case "Escape":
				setOpen(false);
				inputRef.current?.blur();
				break;
		}
	}

	const hasResults = mode === "autocomplete" ? suggestions.length > 0 : fullResults.length > 0;
	const isEmpty = open && !hasResults && !loading && query.trim().length >= 2;

	return (
		<div ref={containerRef} className="relative z-40">
			{/* Terminal-style search box */}
			<div
				className={cn(
					"relative flex items-center overflow-hidden border-2 border-amber-dim bg-card transition-all duration-200",
					"focus-within:border-primary focus-within:neon-border-glow",
				)}
			>
				<div className="pointer-events-none absolute inset-0 scanlines" />
				<span className="select-none whitespace-nowrap px-1 pl-4 font-mono text-[0.85rem] text-amber-dim">
					[QUERY]&gt;
				</span>
				<input
					ref={inputRef}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					onFocus={() => {
						if (hasResults) setOpen(true);
					}}
					onKeyDown={handleKeyDown}
					placeholder="Enter search target..."
					aria-label="Search businesses"
					className="min-h-[48px] flex-1 border-none bg-transparent px-2 py-3 font-sans text-[1.15rem] text-foreground caret-primary outline-none placeholder:text-muted"
				/>
				{loading ? (
					<Loader2 size={16} className="mr-4 animate-spin text-primary/60" />
				) : (
					<div className="mr-4 flex items-center text-amber-dim">
						<Search size={18} />
					</div>
				)}
			</div>

			{/* Error display */}
			{error && (
				<div className="mt-2 flex items-start gap-2 border border-crimson/30 bg-crimson/5 px-3 py-2">
					<span className="shrink-0 font-mono text-[0.65rem] text-crimson">ERR</span>
					<p className="flex-1 font-mono text-[0.7rem] leading-relaxed text-crimson">{error}</p>
					<button
						type="button"
						onClick={() => setError(null)}
						className="shrink-0 cursor-pointer font-mono text-[0.65rem] text-crimson/60 hover:text-crimson"
					>
						dismiss
					</button>
				</div>
			)}

			{/* Dropdown */}
			{open && (hasResults || isEmpty) && (
				<div className="absolute inset-x-0 top-full z-[100] mt-1 max-h-80 overflow-y-auto border-2 border-amber-dim bg-[#0c0a08] shadow-[0_12px_48px_rgba(0,0,0,0.95),0_0_20px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,140,0,0.15)]">
					{hasResults ? (
						<>
							<div className="flex items-center justify-between border-b border-dashed border-surface-border px-4 py-2">
								<span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
									{"// "}
									{mode === "autocomplete" ? "suggestions" : "search results"}
								</span>
								<span className="font-mono text-[0.65rem] text-amber-dim">
									{mode === "autocomplete" ? suggestions.length : fullResults.length}{" "}
									{mode === "autocomplete" ? "matches" : "targets located"}
								</span>
							</div>

							{mode === "autocomplete"
								? suggestions.map((s, i) => (
										<button
											key={s.placeId}
											type="button"
											onClick={() => handleSelectSuggestion(s)}
											onMouseEnter={() => setHighlightIndex(i)}
											className={cn(
												"flex w-full min-h-[44px] cursor-pointer items-start gap-3 border-b border-[rgba(255,140,0,0.04)] px-4 py-3 text-left transition-colors last:border-b-0",
												highlightIndex === i
													? "bg-[rgba(255,140,0,0.08)]"
													: "hover:bg-[rgba(255,140,0,0.06)]",
											)}
										>
											<div className="flex h-9 w-9 shrink-0 items-center justify-center border border-surface-border bg-[rgba(255,140,0,0.08)] font-display text-[0.7rem] text-primary">
												{s.name.charAt(0).toUpperCase()}
											</div>
											<div className="min-w-0 flex-1">
												<p className="truncate font-sans text-[1.05rem] text-foreground">
													{s.name}
												</p>
												<p className="truncate font-mono text-[0.7rem] text-muted-foreground">
													{s.address}
												</p>
											</div>
										</button>
									))
								: fullResults.map((place, i) => (
										<button
											key={place.placeId}
											type="button"
											onClick={() => handleSelectPlace(place)}
											onMouseEnter={() => setHighlightIndex(i)}
											className={cn(
												"flex w-full min-h-[44px] cursor-pointer items-start gap-3 border-b border-[rgba(255,140,0,0.04)] px-4 py-3 text-left transition-colors last:border-b-0",
												highlightIndex === i
													? "bg-[rgba(255,140,0,0.08)]"
													: "hover:bg-[rgba(255,140,0,0.06)]",
											)}
										>
											<div className="flex h-9 w-9 shrink-0 items-center justify-center border border-surface-border bg-[rgba(255,140,0,0.08)] font-display text-[0.7rem] text-primary">
												{place.name.charAt(0).toUpperCase()}
											</div>
											<div className="min-w-0 flex-1">
												<p className="truncate font-sans text-[1.05rem] text-foreground">
													{place.name}
												</p>
												<p className="truncate font-mono text-[0.7rem] text-muted-foreground">
													{place.address}
												</p>
											</div>
											{place.rating && (
												<div className="flex shrink-0 flex-col items-end gap-0.5">
													<StarRating rating={place.rating} size={10} />
													<span className="font-mono text-[0.6rem] text-amber-dim">
														{place.rating.toFixed(1)}
													</span>
												</div>
											)}
										</button>
									))}
						</>
					) : (
						<div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
							<Search size={20} className="text-muted-foreground/30" />
							<p className="font-mono text-xs text-muted-foreground">
								No targets located. Adjust search parameters.
							</p>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
