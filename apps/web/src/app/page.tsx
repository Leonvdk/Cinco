"use client";

import { PlaceDetail } from "@/components/place-detail";
import { PlaceSearch } from "@/components/place-search";
import { StarRating } from "@/components/ui/star-rating";
import { useBookmarks } from "@/lib/hooks/use-bookmarks";
import { useGenerationHistory } from "@/lib/hooks/use-generation-history";
import type { Place } from "@/lib/types";
import { Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

function GlitchTitle({ text }: { text: string }) {
	const titleRef = useRef<HTMLHeadingElement>(null);

	useEffect(() => {
		const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (prefersReduced) return;

		let timeout: ReturnType<typeof setTimeout>;
		function triggerGlitch() {
			titleRef.current?.classList.add("glitching");
			setTimeout(() => titleRef.current?.classList.remove("glitching"), 200);
			timeout = setTimeout(triggerGlitch, 5000 + Math.random() * 3000);
		}
		timeout = setTimeout(triggerGlitch, 3000);
		return () => clearTimeout(timeout);
	}, []);

	return (
		<h1
			ref={titleRef}
			className="relative mb-2 inline-block font-display text-[clamp(1.5rem,4vw,2.25rem)] tracking-[0.08em] text-primary text-neon-glow"
		>
			<span>{text}</span>
			<div
				className="pointer-events-none absolute inset-0 overflow-hidden opacity-0 [.glitching_&]:animate-[glitch-flash_0.15s_steps(2)_forwards]"
				aria-hidden="true"
			>
				<span className="absolute top-0 left-0 block whitespace-nowrap text-crimson [clip-path:inset(20%_0_60%_0)] [.glitching_&]:animate-[glitch-shift-1_0.15s_steps(3)_forwards]">
					{text}
				</span>
			</div>
			<div
				className="pointer-events-none absolute inset-0 overflow-hidden opacity-0 [.glitching_&]:animate-[glitch-flash_0.15s_steps(2)_forwards]"
				aria-hidden="true"
			>
				<span className="absolute top-0 left-0 block whitespace-nowrap text-electric [clip-path:inset(50%_0_20%_0)] [.glitching_&]:animate-[glitch-shift-2_0.15s_steps(3)_forwards]">
					{text}
				</span>
			</div>
		</h1>
	);
}

function StatusBar() {
	const [time, setTime] = useState("");

	useEffect(() => {
		function update() {
			const now = new Date();
			const pad = (n: number) => String(n).padStart(2, "0");
			setTime(
				`${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`,
			);
		}
		update();
		const interval = setInterval(update, 1000);
		return () => clearInterval(interval);
	}, []);

	return (
		<div className="mt-8 flex flex-wrap items-center gap-6 border-t border-dashed border-surface-border pt-3">
			<div className="flex items-center gap-1.5 font-mono text-[0.65rem] tracking-[0.05em] text-muted-foreground">
				<span className="status-dot-amber" />
				CONNECTED
			</div>
			<span className="font-mono text-[0.65rem] text-muted-foreground">
				LAT 34.0522° N — LNG 118.2437° W
			</span>
			<span className="font-mono text-[0.65rem] text-muted-foreground">SECTOR 11Y</span>
			<div className="flex items-center gap-1.5 font-mono text-[0.65rem] tracking-[0.05em] text-muted-foreground">
				<span className="status-dot-red" />
				AI ACTIVE
			</div>
			<span className="font-mono text-[0.65rem] text-muted-foreground">{time}</span>
		</div>
	);
}

function SurveillanceCard({
	name,
	address,
	rating,
	totalReviews,
	category,
	classification,
	cardId,
	onDelete,
	onClick,
}: {
	name: string;
	address: string;
	rating?: number;
	totalReviews?: number;
	category?: string;
	classification: string;
	cardId: string;
	onDelete?: () => void;
	onClick: () => void;
}) {
	return (
		<div className="group relative cursor-pointer bg-card transition-shadow hover:shadow-[0_0_20px_rgba(255,140,0,0.1)]">
			{/* Surveillance corner brackets */}
			<div className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-amber-dim transition-colors group-hover:border-primary" />
			<div className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-amber-dim transition-colors group-hover:border-primary" />
			<div className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-amber-dim transition-colors group-hover:border-primary" />
			<div className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2 border-amber-dim transition-colors group-hover:border-primary" />

			{/* Header bar */}
			<div className="flex items-center justify-between border-b border-surface-border bg-[rgba(255,140,0,0.03)] px-3 py-1.5">
				<span className="font-mono text-[0.55rem] uppercase tracking-[0.15em] text-muted-foreground">
					▸ {classification}
				</span>
				<span className="font-mono text-[0.55rem] tracking-[0.1em] text-primary">{cardId}</span>
			</div>

			{/* Body */}
			<button type="button" onClick={onClick} className="w-full cursor-pointer p-3 text-left">
				<p className="mb-1 font-sans text-[1.15rem] text-foreground">{name}</p>
				<p className="mb-2 font-mono text-[0.7rem] text-muted-foreground">{address}</p>
				<div className="flex items-center gap-3">
					{rating && (
						<span className="font-mono text-[0.7rem] text-primary">
							★ {rating.toFixed(1)}
							{totalReviews ? ` (${totalReviews.toLocaleString()})` : ""}
						</span>
					)}
					{category && (
						<span className="font-mono text-[0.7rem] text-muted-foreground">
							{"// "}
							{category.toUpperCase()}
						</span>
					)}
				</div>
			</button>

			{/* Footer */}
			<div className="flex items-center justify-between border-t border-surface-border px-3 py-1.5">
				<span className="font-mono text-[0.6rem] text-muted-foreground">SAVED</span>
				{onDelete && (
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							onDelete();
						}}
						className="cursor-pointer rounded-sm p-1 text-muted-foreground/30 transition-colors hover:text-destructive"
						aria-label={`Remove ${name}`}
					>
						<Trash2 size={12} />
					</button>
				)}
			</div>
		</div>
	);
}

function SectionHeader({
	marker,
	title,
}: {
	marker: string;
	title: string;
}) {
	return (
		<div className="mb-4 flex items-center gap-3">
			<span className="border border-[rgba(0,200,80,0.4)] px-2 py-0.5 font-mono text-[0.6rem] tracking-[0.1em] text-[#00c850]">
				{marker}
			</span>
			<h2 className="font-display text-[1rem] tracking-[0.08em] text-primary text-neon-glow">
				{title}
			</h2>
		</div>
	);
}

const classificationLabels = [
	"CLASSIFIED — PRIORITY",
	"STANDARD — RECON",
	"ENCRYPTED — INTEL",
	"VERIFIED — ACTIVE",
];

export default function SearchPage() {
	const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);

	const { bookmarks, removeBookmark, mounted: bookmarksMounted } = useBookmarks();
	const { sessions, deleteSession, mounted: historyMounted } = useGenerationHistory();

	const handleSelect = useCallback((place: Place) => {
		setSelectedPlace(place);
	}, []);

	const handleBack = useCallback(() => {
		setSelectedPlace(null);
	}, []);

	const hasBookmarks = bookmarksMounted && bookmarks.length > 0;
	const hasHistory = historyMounted && sessions.length > 0;

	return (
		<div className="mx-auto max-w-5xl px-4 pt-16 pb-8 sm:px-6 lg:px-8 lg:pt-8 2xl:max-w-6xl">
			{!selectedPlace ? (
				<div className="space-y-8">
					{/* Hero */}
					<div className="stagger-fade-up" style={{ "--stagger-index": 0 } as React.CSSProperties}>
						<GlitchTitle text="FIND A BUSINESS" />
						<p className="font-mono text-[0.8rem] uppercase tracking-[0.15em] text-muted-foreground">
							Searching the grid — all sectors unlocked
						</p>
					</div>

					{/* Search */}
					<div
						className="stagger-fade-up relative z-30"
						style={{ "--stagger-index": 1 } as React.CSSProperties}
					>
						<PlaceSearch onSelect={handleSelect} />
					</div>

					{/* Bookmarked Locations — always visible */}
					<div
						className="stagger-fade-up relative z-10"
						style={{ "--stagger-index": 2 } as React.CSSProperties}
					>
						<SectionHeader marker="SEC-01" title="SAVED PLACES" />
						{hasBookmarks ? (
							<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
								{bookmarks.slice(0, 6).map((bm, i) => (
									<SurveillanceCard
										key={bm.placeId}
										name={bm.name}
										address={bm.address}
										rating={bm.rating}
										totalReviews={bm.totalReviews}
										classification={classificationLabels[i % classificationLabels.length]}
										cardId={`BK-${String(i + 1).padStart(4, "0")}`}
										onDelete={() => removeBookmark(bm.placeId)}
										onClick={() =>
											handleSelect({
												placeId: bm.placeId,
												name: bm.name,
												address: bm.address,
												rating: bm.rating,
												totalReviews: bm.totalReviews,
											})
										}
									/>
								))}
							</div>
						) : (
							<div className="flex min-h-[100px] items-center justify-center border border-dashed border-surface-border bg-card/50">
								<p className="font-mono text-[0.75rem] text-muted-foreground">
									NO TARGETS BOOKMARKED — Search and save locations to populate this sector
								</p>
							</div>
						)}
					</div>

					{/* Recent Scans — always visible */}
					<div
						className="stagger-fade-up relative z-10"
						style={{ "--stagger-index": 3 } as React.CSSProperties}
					>
						<SectionHeader marker="SEC-02" title="RECENT SCANS" />
						{hasHistory ? (
							<div className="flex flex-col gap-2">
								{sessions.slice(0, 5).map((session) => (
									<div
										key={session.id}
										className="group flex min-h-[44px] items-center gap-3 border border-surface-border bg-card px-4 py-2.5 transition-all hover:border-amber-dim hover:bg-[rgba(255,140,0,0.04)]"
									>
										<span className="min-w-[80px] font-mono text-[0.65rem] text-muted-foreground">
											{new Date(session.createdAt).toLocaleTimeString([], {
												hour: "2-digit",
												minute: "2-digit",
											})}
										</span>
										<button
											type="button"
											onClick={() =>
												handleSelect({
													placeId: session.placeId,
													name: session.placeName,
													address: "",
												})
											}
											className="min-w-0 flex-1 cursor-pointer text-left"
										>
											<span className="font-sans text-[1rem] text-foreground">
												&quot;{session.placeName}&quot;
											</span>
											<span className="ml-2 font-mono text-[0.65rem] text-amber-dim">
												{session.reviews.length} reviews
											</span>
										</button>
										<button
											type="button"
											onClick={() => deleteSession(session.id)}
											className="shrink-0 cursor-pointer rounded-sm p-1.5 text-muted-foreground/30 transition-colors hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100"
											aria-label={`Delete ${session.placeName} session`}
										>
											<Trash2 size={12} />
										</button>
									</div>
								))}
							</div>
						) : (
							<div className="flex min-h-[80px] items-center justify-center border border-dashed border-surface-border bg-card/50">
								<p className="font-mono text-[0.75rem] text-muted-foreground">
									NO SCAN HISTORY — Previous search sessions will be logged here
								</p>
							</div>
						)}
					</div>

					{/* Operational Guide — always visible */}
					<div
						className="stagger-fade-up relative z-10"
						style={{ "--stagger-index": 4 } as React.CSSProperties}
					>
						<SectionHeader marker="SEC-03" title="OPERATIONAL GUIDE" />
						<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
							<OpStep
								num="01"
								title="Acquire Target"
								desc="Enter search parameters into the terminal. Keywords, location, business type — all valid inputs."
							/>
							<OpStep
								num="02"
								title="Scan & Analyze"
								desc="System cross-references Google Maps data. Real-time results with ratings, locations, and intel."
							/>
							<OpStep
								num="03"
								title="Generate Intel"
								desc="AI analyzes review patterns. Generate review inspiration with custom tones and perspectives."
							/>
							<OpStep
								num="04"
								title="Export & Deploy"
								desc="Copy reviews or push directly to your Telegram contacts for tactical outreach."
							/>
						</div>
					</div>

					{/* Status Bar */}
					<StatusBar />
				</div>
			) : (
				<PlaceDetail place={selectedPlace} onBack={handleBack} />
			)}
		</div>
	);
}

function OpStep({ num, title, desc }: { num: string; title: string; desc: string }) {
	return (
		<div className="relative border border-surface-border bg-card p-4">
			<div className="pointer-events-none absolute top-2 right-3 font-display text-[1.8rem] text-primary opacity-20">
				{num}
			</div>
			<div className="mb-2 font-mono text-[0.75rem] font-bold uppercase tracking-[0.08em] text-primary text-neon-glow">
				{title}
			</div>
			<p className="font-mono text-[0.75rem] leading-relaxed text-muted-foreground">{desc}</p>
		</div>
	);
}
