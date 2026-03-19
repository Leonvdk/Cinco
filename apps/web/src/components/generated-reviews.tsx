"use client";

import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/ui/star-rating";
import type { GeneratedReview, Review } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, ClipboardList, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ShareButton } from "./share-button";

const TONE_COLORS: Record<string, string> = {
	enthusiastic: "bg-amber/15 text-amber",
	friendly: "bg-[rgba(255,140,0,0.08)] text-amber-light",
	casual: "bg-secondary text-secondary-foreground",
	professional: "bg-secondary text-foreground/70",
	grateful: "bg-crimson/10 text-crimson",
	warm: "bg-electric/10 text-electric",
};

function getToneStyle(tone: string) {
	return TONE_COLORS[tone.toLowerCase()] || "bg-secondary text-secondary-foreground";
}

interface GeneratedReviewsProps {
	reviews: GeneratedReview[];
	originalReviews?: Review[];
	onRegenerate?: (id: string) => void;
	regeneratingId?: string | null;
}

export function GeneratedReviews({
	reviews,
	originalReviews,
	onRegenerate,
	regeneratingId,
}: GeneratedReviewsProps) {
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const [showComparison, setShowComparison] = useState(false);

	async function copyReview(review: GeneratedReview) {
		await navigator.clipboard.writeText(review.text);
		setCopiedId(review.id);
		toast.success("Review copied to clipboard");
		setTimeout(() => setCopiedId(null), 2000);
	}

	async function copyAll() {
		const allText = reviews
			.map((r, i) => `Review ${i + 1} (by ${r.persona}, ${r.tone}):\n${r.text}`)
			.join("\n\n---\n\n");
		await navigator.clipboard.writeText(allText);
		toast.success(`${reviews.length} reviews copied to clipboard`);
	}

	const positiveOriginals = (originalReviews || []).filter((r) => r.rating >= 4 && r.text);

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between gap-2">
				<h3 className="font-mono text-[0.75rem] font-bold uppercase tracking-[0.1em] text-primary">
					Generated Reviews
				</h3>
				<div className="flex items-center gap-2">
					{positiveOriginals.length > 0 && (
						<Button
							size="sm"
							variant={showComparison ? "secondary" : "ghost"}
							onClick={() => setShowComparison(!showComparison)}
							className="gap-1.5"
						>
							{showComparison ? <EyeOff size={14} /> : <Eye size={14} />}
							<span className="hidden sm:inline">Compare</span>
						</Button>
					)}
					<Button size="sm" variant="outline" onClick={copyAll} className="gap-1.5">
						<ClipboardList size={14} />
						Copy All
					</Button>
				</div>
			</div>

			{showComparison && positiveOriginals.length > 0 && (
				<div className="border border-surface-border bg-secondary p-4">
					<h4 className="mb-3 font-mono text-[0.65rem] font-bold uppercase tracking-[0.15em] text-primary">
						Original Positive Reviews
					</h4>
					<div className="space-y-2">
						{positiveOriginals.slice(0, 5).map((review, i) => (
							<div
								key={`orig-${review.author}-${i}`}
								className="border border-surface-border bg-card p-3"
							>
								<div className="mb-1 flex items-center gap-2">
									<span className="font-sans text-[0.85rem] text-foreground">{review.author}</span>
									<StarRating rating={review.rating} size={10} />
								</div>
								<p className="max-w-prose font-sans text-[0.8rem] leading-relaxed text-foreground/70">
									{review.text}
								</p>
							</div>
						))}
					</div>
				</div>
			)}

			<div className="grid gap-3">
				{reviews.map((review, index) => (
					<div
						key={review.id}
						className={cn(
							"stagger-fade-up group border border-surface-border bg-card p-4 transition-all hover:border-amber-dim sm:p-5",
							regeneratingId === review.id && "animate-pulse opacity-60",
						)}
						style={{ "--stagger-index": index } as React.CSSProperties}
					>
						<div className="mb-3 flex items-start justify-between gap-2">
							<div className="flex items-center gap-3">
								<div className="flex h-8 w-8 shrink-0 items-center justify-center border border-surface-border bg-[rgba(255,140,0,0.08)] font-display text-[0.65rem] text-primary">
									{review.persona.charAt(0).toUpperCase()}
								</div>
								<div>
									<span className="font-sans text-[0.95rem] text-foreground">{review.persona}</span>
									<div className="flex items-center gap-2">
										<StarRating rating={review.rating} size={12} />
										<span
											className={cn(
												"px-2 py-0.5 font-mono text-[0.6rem]",
												getToneStyle(review.tone),
											)}
										>
											{review.tone}
										</span>
									</div>
								</div>
							</div>
							<div className="flex items-center gap-1">
								{onRegenerate && (
									<button
										type="button"
										onClick={() => onRegenerate(review.id)}
										disabled={!!regeneratingId}
										className="flex h-8 items-center gap-1 px-2 font-mono text-[0.65rem] text-muted-foreground transition-colors hover:bg-[rgba(255,140,0,0.06)] hover:text-foreground disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100"
										title="Regenerate this review"
									>
										<RefreshCw
											size={13}
											className={regeneratingId === review.id ? "animate-spin" : ""}
										/>
									</button>
								)}
								<ShareButton text={review.text} />
								<button
									type="button"
									onClick={() => copyReview(review)}
									className="flex h-8 items-center gap-1.5 px-2.5 font-mono text-[0.65rem] text-muted-foreground transition-colors hover:bg-[rgba(255,140,0,0.06)] hover:text-foreground"
								>
									{copiedId === review.id ? (
										<>
											<Check size={13} className="text-amber-light" />
											<span className="text-amber-light">Copied</span>
										</>
									) : (
										<>
											<Copy size={13} />
											<span className="hidden sm:inline">Copy</span>
										</>
									)}
								</button>
							</div>
						</div>
						<p className="max-w-prose font-sans text-[0.9rem] leading-relaxed text-foreground/80">
							{review.text}
						</p>
					</div>
				))}
			</div>
		</div>
	);
}
