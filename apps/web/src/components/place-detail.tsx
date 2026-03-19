"use client";

import { GeneratedReviews } from "@/components/generated-reviews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StarRating } from "@/components/ui/star-rating";
import { apiPost } from "@/lib/api";
import { useBookmarks } from "@/lib/hooks/use-bookmarks";
import { useGenerationHistory } from "@/lib/hooks/use-generation-history";
import { usePlaceTopics } from "@/lib/hooks/use-place-topics";
import type {
	GeneratedReview,
	GenerationPreferences,
	Place,
	PlaceDetails,
	Review,
	Topic,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import {
	ArrowLeft,
	Bookmark,
	BookmarkCheck,
	ChevronDown,
	ChevronUp,
	Globe,
	Loader2,
	Phone,
	Plus,
	RefreshCw,
	Sparkles,
	X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const detailsCache = new Map<string, PlaceDetails>();

const AVAILABLE_TONES = [
	"enthusiastic",
	"friendly",
	"casual",
	"professional",
	"grateful",
	"warm",
	"humorous",
];
const LANGUAGES = [
	"English",
	"Spanish",
	"French",
	"German",
	"Dutch",
	"Italian",
	"Portuguese",
	"Japanese",
	"Korean",
	"Chinese",
	"Arabic",
];

interface PlaceDetailProps {
	place: Place;
	onBack: () => void;
}

export function PlaceDetail({ place, onBack }: PlaceDetailProps) {
	const [details, setDetails] = useState<PlaceDetails | null>(
		detailsCache.get(place.placeId) || null,
	);
	const [loading, setLoading] = useState(!detailsCache.has(place.placeId));
	const [error, setError] = useState<string | null>(null);

	const [topics, setTopics] = useState<Topic[]>([]);
	const [analyzingTopics, setAnalyzingTopics] = useState(false);
	const [topicsAnalyzed, setTopicsAnalyzed] = useState(false);
	const [analyzeError, setAnalyzeError] = useState<string | null>(null);
	const [customTopicInput, setCustomTopicInput] = useState("");

	const [reviewCount, setReviewCount] = useState(5);
	const [generatedReviews, setGeneratedReviews] = useState<GeneratedReview[]>([]);
	const [generating, setGenerating] = useState(false);
	const [generateError, setGenerateError] = useState<string | null>(null);
	const [regeneratingId, setRegeneratingId] = useState<string | null>(null);

	const [preferences, setPreferences] = useState<GenerationPreferences>({
		tones: [],
		length: "medium",
		languages: [{ language: "English", weight: 100 }],
		emptyReviewPercent: 0,
	});

	const [showAllReviews, setShowAllReviews] = useState(false);

	const generatedRef = useRef<HTMLDivElement>(null);
	const { isBookmarked, addBookmark, removeBookmark } = useBookmarks();
	const { saveSession } = useGenerationHistory();
	const { getTopicsForPlace, saveTopicsForPlace, mergeTopicsForPlace } = usePlaceTopics();

	const bookmarked = isBookmarked(place.placeId);

	// Reset generation state when switching places
	useEffect(() => {
		setGeneratedReviews([]);
		setGenerateError(null);
		setRegeneratingId(null);
	}, [place.placeId]);

	// Load saved topics on mount
	useEffect(() => {
		const saved = getTopicsForPlace(place.placeId);
		if (saved.length > 0) {
			setTopics(saved);
			setTopicsAnalyzed(true);
		}
	}, [place.placeId, getTopicsForPlace]);

	// Auto-save topics whenever they change (after initial load)
	const topicsRef = useRef(topics);
	useEffect(() => {
		topicsRef.current = topics;
	}, [topics]);
	const saveTopicsTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => {
		if (!topicsAnalyzed) return;
		clearTimeout(saveTopicsTimeout.current);
		saveTopicsTimeout.current = setTimeout(() => {
			saveTopicsForPlace(place.placeId, topics);
		}, 500);
		return () => clearTimeout(saveTopicsTimeout.current);
	}, [topics, topicsAnalyzed, place.placeId, saveTopicsForPlace]);

	// Step 1: Load basic details
	useEffect(() => {
		const cached = detailsCache.get(place.placeId);
		if (cached) {
			setDetails(cached);
			setLoading(false);
			return;
		}

		let cancelled = false;
		setLoading(true);
		setError(null);

		apiPost<PlaceDetails>("/api/places/details", { placeId: place.placeId })
			.then((data) => {
				if (cancelled) return;
				detailsCache.set(place.placeId, data);
				setDetails(data);
			})
			.catch((err) => {
				if (cancelled) return;
				setError(
					err instanceof Error
						? err.message
						: "Failed to load place details — check the browser console for more info.",
				);
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [place.placeId]);

	const allReviews = useMemo(() => details?.reviews || [], [details?.reviews]);

	const analyzeReviews = useCallback(
		async (reviews?: Review[]) => {
			const toAnalyze = reviews || allReviews;
			if (!toAnalyze.length) return;
			setAnalyzingTopics(true);
			setAnalyzeError(null);
			try {
				const data = await apiPost<{ topics: string[] }>("/api/reviews/analyze", {
					placeName: details?.name || place.name,
					reviews: toAnalyze,
				});
				const extracted: Topic[] = (data.topics || []).map((t, i) => ({
					id: `ext-${Date.now()}-${i}`,
					label: t,
					source: "extracted" as const,
				}));

				const savedTopics = getTopicsForPlace(place.placeId);
				if (savedTopics.length > 0) {
					const merged = mergeTopicsForPlace(place.placeId, extracted);
					setTopics(merged);
				} else {
					setTopics(extracted);
				}

				setTopicsAnalyzed(true);
				toast.success(`Found ${extracted.length} topics from ${toAnalyze.length} reviews`);
			} catch (err) {
				const msg =
					err instanceof Error
						? err.message
						: "Failed to analyze reviews — check the browser console for more info.";
				setAnalyzeError(msg);
				setTopicsAnalyzed(true);
			} finally {
				setAnalyzingTopics(false);
			}
		},
		[allReviews, details?.name, place.name, place.placeId, getTopicsForPlace, mergeTopicsForPlace],
	);

	// Auto-analyze topics once details load (if no saved topics exist)
	useEffect(() => {
		if (topicsAnalyzed || analyzingTopics || !allReviews.length) return;
		const hasSavedTopics = getTopicsForPlace(place.placeId).length > 0;
		if (!hasSavedTopics) {
			analyzeReviews(allReviews);
		}
	}, [
		allReviews,
		topicsAnalyzed,
		analyzingTopics,
		analyzeReviews,
		place.placeId,
		getTopicsForPlace,
	]);

	function addCustomTopic() {
		const label = customTopicInput.trim();
		if (!label) return;
		if (topics.some((t) => t.label.toLowerCase() === label.toLowerCase())) {
			toast.error("Topic already added");
			return;
		}
		setTopics((prev) => [...prev, { id: `custom-${Date.now()}`, label, source: "custom" }]);
		setCustomTopicInput("");
		toast.success(`Added topic "${label}"`);
	}

	function removeTopic(id: string) {
		setTopics((prev) => prev.filter((t) => t.id !== id));
	}

	async function generateReviews() {
		setGenerating(true);
		setGenerateError(null);
		try {
			const data = await apiPost<{ reviews: GeneratedReview[] }>("/api/reviews/generate", {
				placeName: details?.name || place.name,
				reviews: allReviews,
				topics: topics.map((t) => t.label),
				count: reviewCount,
				preferences,
			});
			setGeneratedReviews(data.reviews || []);
			toast.success(`Generated ${data.reviews?.length || 0} reviews`);

			saveSession({
				placeId: place.placeId,
				placeName: details?.name || place.name,
				topics,
				reviews: data.reviews || [],
				preferences,
			});

			setTimeout(
				() => generatedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
				150,
			);
		} catch (err) {
			const msg =
				err instanceof Error
					? err.message
					: "Failed to generate reviews — check the browser console for more info.";
			setGenerateError(msg);
			toast.error(msg);
		} finally {
			setGenerating(false);
		}
	}

	async function regenerateSingle(id: string) {
		setRegeneratingId(id);
		try {
			const data = await apiPost<{ reviews: GeneratedReview[] }>("/api/reviews/generate", {
				placeName: details?.name || place.name,
				reviews: allReviews,
				topics: topics.map((t) => t.label),
				count: 1,
				preferences,
			});
			const newReview = data.reviews?.[0];
			if (newReview) {
				setGeneratedReviews((prev) => prev.map((r) => (r.id === id ? { ...newReview, id } : r)));
				toast.success("Review regenerated");
			}
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to regenerate review";
			toast.error(msg);
		} finally {
			setRegeneratingId(null);
		}
	}

	function removeReview(id: string) {
		setGeneratedReviews((prev) => prev.filter((r) => r.id !== id));
		toast("Review removed");
	}

	function toggleBookmark() {
		if (bookmarked) {
			removeBookmark(place.placeId);
			toast("Bookmark removed");
		} else {
			addBookmark(details || place);
			toast.success("Place bookmarked");
		}
	}

	function toggleTone(tone: string) {
		setPreferences((p) => ({
			...p,
			tones: p.tones.includes(tone) ? p.tones.filter((t) => t !== tone) : [...p.tones, tone],
		}));
	}

	function addLanguage(lang: string) {
		setPreferences((p) => {
			if (p.languages.length >= 3) return p;
			if (p.languages.some((l) => l.language === lang)) return p;
			const evenWeight = Math.floor(100 / (p.languages.length + 1));
			const remainder = 100 - evenWeight * (p.languages.length + 1);
			const updated = p.languages.map((l, i) => ({
				...l,
				weight: evenWeight + (i === 0 ? remainder : 0),
			}));
			return { ...p, languages: [...updated, { language: lang, weight: evenWeight }] };
		});
	}

	function removeLanguage(lang: string) {
		setPreferences((p) => {
			const filtered = p.languages.filter((l) => l.language !== lang);
			if (filtered.length === 0) return p;
			const evenWeight = Math.floor(100 / filtered.length);
			const remainder = 100 - evenWeight * filtered.length;
			return {
				...p,
				languages: filtered.map((l, i) => ({
					...l,
					weight: evenWeight + (i === 0 ? remainder : 0),
				})),
			};
		});
	}

	function setLanguageWeight(lang: string, newWeight: number) {
		setPreferences((p) => {
			const idx = p.languages.findIndex((l) => l.language === lang);
			if (idx === -1) return p;
			const clamped = Math.max(0, Math.min(100, newWeight));
			const others = p.languages.filter((_, i) => i !== idx);
			const othersTotal = others.reduce((sum, l) => sum + l.weight, 0);
			const remaining = 100 - clamped;
			const updated = p.languages.map((l, i) => {
				if (i === idx) return { ...l, weight: clamped };
				if (othersTotal === 0) {
					return { ...l, weight: Math.round(remaining / others.length) };
				}
				return { ...l, weight: Math.round((l.weight / othersTotal) * remaining) };
			});
			const total = updated.reduce((sum, l) => sum + l.weight, 0);
			if (total !== 100 && updated.length > 0) {
				const fixIdx = updated.findIndex((_, i) => i !== idx);
				if (fixIdx !== -1) updated[fixIdx].weight += 100 - total;
			}
			return { ...p, languages: updated };
		});
	}

	const positiveCount = useMemo(() => allReviews.filter((r) => r.rating >= 4).length, [allReviews]);

	const displayedReviews = useMemo(
		() => (showAllReviews ? allReviews : allReviews.slice(0, 5)),
		[allReviews, showAllReviews],
	);

	if (loading) {
		return (
			<div className="flex flex-col items-center gap-4 py-20">
				<Loader2 size={24} className="animate-spin text-primary/60" />
				<p className="font-mono text-[0.75rem] text-muted-foreground">Loading place details...</p>
			</div>
		);
	}

	if (error) {
		return (
			<div className="space-y-4">
				<BackButton onClick={onBack} />
				<ErrorBanner
					message={error}
					onRetry={() => {
						setError(null);
						setLoading(true);
						detailsCache.delete(place.placeId);
					}}
				/>
			</div>
		);
	}

	return (
		<div className="space-y-5">
			<BackButton onClick={onBack} />

			{/* Place header card — full-width above the columns */}
			<div className="border border-surface-border bg-card">
				<div className="flex items-center justify-between border-b border-dashed border-surface-border bg-[rgba(255,140,0,0.03)] px-4 py-1.5">
					<span className="font-mono text-[0.55rem] uppercase tracking-[0.15em] text-muted-foreground">
						▸ TARGET PROFILE
					</span>
					<button
						type="button"
						onClick={toggleBookmark}
						className={cn(
							"cursor-pointer p-1 transition-colors",
							bookmarked ? "text-primary" : "text-muted-foreground/30 hover:text-muted-foreground",
						)}
					>
						{bookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
					</button>
				</div>
				<div className="p-4">
					<h2 className="mb-1 font-sans text-[1.25rem] text-foreground">
						{details?.name || place.name}
					</h2>
					<p className="font-mono text-[0.7rem] text-muted-foreground">
						{details?.address || place.address}
					</p>
					<div className="mt-3 flex flex-wrap items-center gap-3">
						{details?.rating && (
							<span className="font-mono text-[0.75rem] text-primary">
								★ {details.rating.toFixed(1)}
								{details.totalReviews ? ` (${details.totalReviews.toLocaleString()})` : ""}
							</span>
						)}
						{details?.website && (
							<a
								href={details.website}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1 border border-surface-border px-2 py-1 font-mono text-[0.65rem] text-muted-foreground transition-colors hover:border-amber-dim hover:text-foreground"
							>
								<Globe size={11} />
								Website
							</a>
						)}
						{details?.phone && (
							<a
								href={`tel:${details.phone}`}
								className="inline-flex items-center gap-1 border border-surface-border px-2 py-1 font-mono text-[0.65rem] text-muted-foreground transition-colors hover:border-amber-dim hover:text-foreground"
							>
								<Phone size={11} />
								{details.phone}
							</a>
						)}
					</div>
				</div>
			</div>

			{/* Two-column layout: left = generation, right = reviews */}
			<div className="grid gap-5 lg:grid-cols-[1fr_380px]">
				{/* ====== LEFT COLUMN: Topics + Generation + Results ====== */}
				<div className="space-y-5">
					{/* Topic analysis */}
					<div className="border border-surface-border bg-card p-5">
						<div className="space-y-3">
							<div className="flex items-center justify-between">
								<h3 className="font-mono text-[0.75rem] font-bold uppercase tracking-[0.1em] text-primary">
									Review Topics
								</h3>
								{topicsAnalyzed && (
									<Button
										size="sm"
										variant="ghost"
										onClick={() => analyzeReviews()}
										disabled={analyzingTopics || allReviews.length === 0}
										className="h-7 text-xs"
									>
										<RefreshCw size={12} className={analyzingTopics ? "animate-spin" : ""} />
										Re-analyze
									</Button>
								)}
							</div>

							{analyzingTopics && (
								<div className="flex items-center gap-2 font-mono text-[0.7rem] text-muted-foreground">
									<Loader2 size={12} className="animate-spin" />
									Analyzing {allReviews.filter((r) => r.rating >= 4).length} positive reviews for
									topics...
								</div>
							)}

							{analyzeError && (
								<ErrorBanner message={analyzeError} onRetry={() => analyzeReviews()} />
							)}

							{topicsAnalyzed && topics.length > 0 && (
								<div className="flex flex-wrap gap-1.5">
									{topics.map((topic) => (
										<span
											key={topic.id}
											className={cn(
												"inline-flex items-center gap-1 px-2.5 py-0.5 font-mono text-[0.65rem]",
												topic.source === "extracted"
													? "bg-amber/10 text-primary"
													: "bg-electric/10 text-electric",
											)}
										>
											{topic.label}
											<button
												type="button"
												onClick={() => removeTopic(topic.id)}
												className="cursor-pointer p-0.5 transition-colors hover:text-crimson"
											>
												<X size={9} />
											</button>
										</span>
									))}
								</div>
							)}

							{topicsAnalyzed && topics.length === 0 && !analyzeError && positiveCount === 0 && (
								<p className="font-mono text-[0.7rem] text-muted-foreground">
									No positive reviews detected. Add custom topics below.
								</p>
							)}

							<div className="flex gap-2">
								<Input
									value={customTopicInput}
									onChange={(e) => setCustomTopicInput(e.target.value)}
									placeholder="Add a custom topic..."
									onKeyDown={(e) => {
										if (e.key === "Enter") {
											e.preventDefault();
											addCustomTopic();
										}
									}}
									className="h-8 flex-1 text-xs"
								/>
								<Button
									size="sm"
									variant="outline"
									onClick={addCustomTopic}
									disabled={!customTopicInput.trim()}
									className="h-8 w-8 p-0"
								>
									<Plus size={14} />
								</Button>
							</div>
						</div>
					</div>

					{/* Generation controls */}
					<div className="border border-surface-border bg-card p-5">
						<div className="space-y-4">
							<h3 className="font-mono text-[0.75rem] font-bold uppercase tracking-[0.1em] text-primary">
								Generate Reviews
							</h3>

							<div className="space-y-1.5">
								<label
									htmlFor="review-count"
									className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground"
								>
									Count
								</label>
								<div className="flex items-center gap-2">
									<input
										id="review-count"
										type="range"
										min={1}
										max={100}
										value={Math.min(reviewCount, 100)}
										onChange={(e) => setReviewCount(Number(e.target.value))}
										className="h-1.5 flex-1 cursor-pointer appearance-none bg-secondary accent-primary"
									/>
									<input
										type="number"
										min={1}
										max={5000}
										value={reviewCount}
										onChange={(e) => {
											const v = Number(e.target.value);
											if (v >= 1 && v <= 5000) setReviewCount(v);
										}}
										className="w-16 border border-surface-border bg-card px-2 py-1 text-center font-mono text-[0.75rem] font-bold tabular-nums text-foreground"
									/>
								</div>
							</div>

							<div className="space-y-2">
								<div className="flex items-center justify-between">
									<span className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">
										Languages ({preferences.languages.length}/3)
									</span>
									{preferences.languages.length < 3 && (
										<LanguageDropdown
											languages={LANGUAGES.filter(
												(l) => !preferences.languages.some((pl) => pl.language === l),
											)}
											onSelect={addLanguage}
										/>
									)}
								</div>

								{preferences.languages.map((lw) => (
									<div key={lw.language} className="flex items-center gap-2">
										<span className="w-20 shrink-0 truncate font-mono text-[0.7rem] text-foreground">
											{lw.language}
										</span>
										<input
											type="range"
											min={0}
											max={100}
											value={lw.weight}
											onChange={(e) => setLanguageWeight(lw.language, Number(e.target.value))}
											disabled={preferences.languages.length === 1}
											className="h-1.5 flex-1 cursor-pointer appearance-none bg-secondary accent-primary disabled:opacity-40"
										/>
										<span className="w-10 text-right font-mono text-[0.65rem] tabular-nums text-amber-dim">
											{lw.weight}%
										</span>
										{preferences.languages.length > 1 && (
											<button
												type="button"
												onClick={() => removeLanguage(lw.language)}
												className="cursor-pointer p-0.5 text-muted-foreground/40 transition-colors hover:text-crimson"
											>
												<X size={11} />
											</button>
										)}
									</div>
								))}

								{preferences.languages.length > 1 && (
									<p className="font-mono text-[0.55rem] text-muted-foreground">
										Reviews will be distributed across languages by weight. e.g.{" "}
										{preferences.languages.map((l) => `${l.weight}% ${l.language}`).join(", ")}
									</p>
								)}
							</div>

							<div className="space-y-1.5">
								<span className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">
									Tone
								</span>
								<div className="flex flex-wrap gap-1">
									{AVAILABLE_TONES.map((tone) => (
										<button
											key={tone}
											type="button"
											onClick={() => toggleTone(tone)}
											className={cn(
												"cursor-pointer border px-2.5 py-0.5 font-mono text-[0.65rem] capitalize transition-all duration-150",
												preferences.tones.includes(tone)
													? "border-primary bg-primary/10 text-primary"
													: "border-surface-border text-muted-foreground hover:border-amber-dim hover:text-foreground",
											)}
										>
											{tone}
										</button>
									))}
								</div>
							</div>

							<div className="space-y-1.5">
								<span className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">
									Length
								</span>
								<div className="flex gap-1.5">
									{(["short", "medium", "detailed", "variable"] as const).map((len) => (
										<button
											key={len}
											type="button"
											onClick={() => setPreferences((p) => ({ ...p, length: len }))}
											className={cn(
												"cursor-pointer border px-3 py-1 font-mono text-[0.65rem] capitalize transition-all duration-150",
												preferences.length === len
													? "border-primary bg-primary/10 text-primary"
													: "border-surface-border text-muted-foreground hover:border-amber-dim hover:text-foreground",
											)}
										>
											{len}
										</button>
									))}
								</div>
							</div>

							<div className="space-y-1.5">
								<div className="flex items-center justify-between">
									<span className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">
										Rating-only reviews
									</span>
									<span className="font-mono text-[0.65rem] tabular-nums text-amber-dim">
										{preferences.emptyReviewPercent}%
									</span>
								</div>
								<input
									type="range"
									min={0}
									max={80}
									step={5}
									value={preferences.emptyReviewPercent}
									onChange={(e) =>
										setPreferences((p) => ({ ...p, emptyReviewPercent: Number(e.target.value) }))
									}
									className="h-1.5 w-full cursor-pointer appearance-none bg-secondary accent-primary"
								/>
								<p className="font-mono text-[0.55rem] text-muted-foreground">
									{preferences.emptyReviewPercent === 0
										? "All reviews will have text."
										: `~${Math.round((preferences.emptyReviewPercent / 100) * reviewCount)} of ${reviewCount} reviews will be star-only (no text), like real Google reviews.`}
								</p>
							</div>

							{generateError && <ErrorBanner message={generateError} onRetry={generateReviews} />}

							<Button onClick={generateReviews} disabled={generating} className="w-full">
								{generating ? (
									<>
										<Loader2 size={16} className="animate-spin" />
										Generating{reviewCount > 20 ? ` (${Math.ceil(reviewCount / 20)} batches)` : ""}...
									</>
								) : (
									<>
										<Sparkles size={16} />
										Generate {reviewCount.toLocaleString()} Reviews
									</>
								)}
							</Button>
							{reviewCount > 100 && !generating && (
								<p className="font-mono text-[0.55rem] text-muted-foreground">
									Large batches are processed in parallel ({Math.ceil(reviewCount / 20)} API calls). This may take a while and use more API credits.
								</p>
							)}
						</div>
					</div>

					{/* Generated reviews */}
					<div ref={generatedRef}>
						{generatedReviews.length > 0 && (
							<GeneratedReviews
								reviews={generatedReviews}
								originalReviews={details?.reviews}
								onRegenerate={regenerateSingle}
								onRemove={removeReview}
								regeneratingId={regeneratingId}
								businessName={details?.name || place.name}
								businessUrl={details?.googleMapsUri}
							/>
						)}
					</div>
				</div>

				{/* ====== RIGHT COLUMN: Reviews (sticky) ====== */}
				{allReviews.length > 0 ? (
					<div className="lg:sticky lg:top-4 lg:self-start">
						<div className="border border-surface-border bg-card">
							<div className="flex items-center justify-between border-b border-dashed border-surface-border px-4 py-2.5">
								<span className="font-mono text-[0.65rem] uppercase tracking-[0.15em] text-muted-foreground">
									{"// reviews "}({allReviews.length})
								</span>
								<span className="bg-amber/10 px-2 py-0.5 font-mono text-[0.6rem] text-primary">
									{positiveCount} positive
								</span>
							</div>
							<div className="max-h-[calc(100dvh-10rem)] space-y-2 overflow-y-auto p-3">
								{displayedReviews.map((review: Review, i: number) => (
									<div
										key={`review-${review.author}-${i}`}
										className={cn(
											"border border-surface-border p-3 transition-all",
											review.rating >= 4 ? "border-l-2 border-l-primary/60" : "",
										)}
									>
										<div className="mb-1 flex items-center justify-between">
											<div className="flex items-center gap-1.5">
												<span className="font-sans text-[0.85rem] text-foreground">
													{review.author}
												</span>
												<span className="font-mono text-[0.6rem] text-muted-foreground">
													{review.date ? new Date(review.date).toLocaleDateString() : review.time}
												</span>
											</div>
											<StarRating rating={review.rating} size={10} />
										</div>
										{review.text && (
											<p className="font-sans text-[0.85rem] leading-relaxed text-foreground/70">
												{review.text}
											</p>
										)}
									</div>
								))}
							</div>
							{allReviews.length > 5 && (
								<div className="border-t border-dashed border-surface-border px-4 py-2.5">
									<button
										type="button"
										onClick={() => setShowAllReviews(!showAllReviews)}
										className="flex cursor-pointer items-center gap-1 font-mono text-[0.7rem] text-primary transition-colors hover:text-primary/80"
									>
										{showAllReviews ? (
											<>
												<ChevronUp size={13} /> Show less
											</>
										) : (
											<>
												<ChevronDown size={13} /> Show all {allReviews.length} reviews
											</>
										)}
									</button>
								</div>
							)}
						</div>
					</div>
				) : (
					details && (
						<div className="border border-dashed border-surface-border bg-card p-5 text-center">
							<p className="font-mono text-[0.7rem] text-muted-foreground">
								No reviews detected. Add custom topics to generate intel.
							</p>
						</div>
					)
				)}
			</div>
		</div>
	);
}

function BackButton({ onClick }: { onClick: () => void }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex cursor-pointer items-center gap-1.5 font-mono text-[0.7rem] text-muted-foreground transition-colors hover:text-foreground"
		>
			<ArrowLeft size={14} />
			&lt; Back to search
		</button>
	);
}

function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
	return (
		<div className="flex items-center justify-between border border-crimson/30 bg-crimson/5 px-3 py-2 font-mono text-[0.7rem] text-crimson">
			<span>{message}</span>
			{onRetry && (
				<button
					type="button"
					onClick={onRetry}
					className="ml-3 cursor-pointer font-medium underline hover:no-underline"
				>
					Retry
				</button>
			)}
		</div>
	);
}

function LanguageDropdown({
	languages,
	onSelect,
}: {
	languages: string[];
	onSelect: (lang: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const [highlightIndex, setHighlightIndex] = useState(-1);
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		function handleClickOutside(e: MouseEvent) {
			if (ref.current && !ref.current.contains(e.target as Node)) {
				setOpen(false);
			}
		}
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [open]);

	function handleSelect(lang: string) {
		onSelect(lang);
		setOpen(false);
		setHighlightIndex(-1);
	}

	function handleKeyDown(e: React.KeyboardEvent) {
		if (!open) {
			if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
				e.preventDefault();
				setOpen(true);
				setHighlightIndex(0);
			}
			return;
		}
		switch (e.key) {
			case "ArrowDown":
				e.preventDefault();
				setHighlightIndex((i) => (i < languages.length - 1 ? i + 1 : 0));
				break;
			case "ArrowUp":
				e.preventDefault();
				setHighlightIndex((i) => (i > 0 ? i - 1 : languages.length - 1));
				break;
			case "Enter":
				e.preventDefault();
				if (highlightIndex >= 0 && highlightIndex < languages.length) {
					handleSelect(languages[highlightIndex]);
				}
				break;
			case "Escape":
				e.preventDefault();
				setOpen(false);
				setHighlightIndex(-1);
				break;
		}
	}

	return (
		<div ref={ref} className="relative">
			<button
				type="button"
				onClick={() => {
					setOpen(!open);
					if (!open) setHighlightIndex(-1);
				}}
				onKeyDown={handleKeyDown}
				className={cn(
					"flex h-7 cursor-pointer items-center gap-1.5 border px-2 font-mono text-[0.65rem] transition-all duration-150",
					open
						? "border-primary bg-primary/10 text-primary"
						: "border-surface-border text-muted-foreground hover:border-amber-dim hover:text-foreground",
				)}
			>
				<Plus size={10} />
				add language
				<ChevronDown
					size={10}
					className={cn("transition-transform duration-150", open && "rotate-180")}
				/>
			</button>

			{open && languages.length > 0 && (
				<div className="absolute right-0 top-full z-50 mt-1 min-w-[160px] border border-surface-border bg-card shadow-lg">
					<div className="border-b border-dashed border-surface-border px-3 py-1.5">
						<span className="font-mono text-[0.55rem] uppercase tracking-[0.15em] text-muted-foreground">
							{"// select language"}
						</span>
					</div>
					<div className="max-h-48 overflow-y-auto py-0.5">
						{languages.map((lang, i) => (
							<button
								key={lang}
								type="button"
								onClick={() => handleSelect(lang)}
								onMouseEnter={() => setHighlightIndex(i)}
								className={cn(
									"flex w-full min-h-[32px] cursor-pointer items-center px-3 py-1.5 text-left font-mono text-[0.7rem] transition-colors",
									highlightIndex === i
										? "bg-[rgba(255,140,0,0.08)] text-primary"
										: "text-foreground/80 hover:bg-[rgba(255,140,0,0.05)]",
								)}
							>
								{lang}
							</button>
						))}
					</div>
				</div>
			)}
		</div>
	);
}
