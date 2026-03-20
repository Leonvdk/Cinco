"use client";

import { api } from "@/../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiGet, apiPost } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
	Check,
	CircleAlert,
	ExternalLink,
	Eye,
	EyeOff,
	Key,
	Loader2,
	RotateCcw,
	Save,
	Sliders,
} from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface KeyStatus {
	configured: boolean;
	masked: string;
}

interface SettingsResponse {
	google: KeyStatus;
	openai: KeyStatus;
}

const DEFAULT_REVIEW_COUNT = 5;
const DEFAULT_AUTO_ANALYZE = true;

export default function SettingsPage() {
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [status, setStatus] = useState<SettingsResponse | null>(null);

	const [googleKey, setGoogleKey] = useState("");
	const [openaiKey, setOpenaiKey] = useState("");
	const [showGoogle, setShowGoogle] = useState(false);
	const [showOpenai, setShowOpenai] = useState(false);

	const [defaultCount, setDefaultCount] = useState(DEFAULT_REVIEW_COUNT);
	const [autoAnalyze, setAutoAnalyze] = useState(DEFAULT_AUTO_ANALYZE);

	const userSettings = useQuery(api.userSettings.get);
	const saveSettingsMutation = useMutation(api.userSettings.save);
	const resetSettingsMutation = useMutation(api.userSettings.reset);

	// Sync Convex settings into local state once loaded
	useEffect(() => {
		if (userSettings === undefined) return; // still loading
		if (userSettings?.defaultReviewCount !== undefined) {
			setDefaultCount(userSettings.defaultReviewCount);
		}
		if (userSettings?.autoAnalyze !== undefined) {
			setAutoAnalyze(userSettings.autoAnalyze);
		}
	}, [userSettings]);

	useEffect(() => {
		apiGet<SettingsResponse>("/api/settings")
			.then((data) => setStatus(data))
			.catch(() => toast.error("Failed to load settings"))
			.finally(() => setLoading(false));
	}, []);

	async function saveApiKeys() {
		const updates: Record<string, string> = {};
		if (googleKey.trim()) updates.google = googleKey.trim();
		if (openaiKey.trim()) updates.openai = openaiKey.trim();

		if (Object.keys(updates).length === 0) {
			toast.error("Enter at least one API key to save");
			return;
		}

		setSaving(true);
		try {
			await apiPost("/api/settings", updates);
			toast.success("API keys saved and active");
			setGoogleKey("");
			setOpenaiKey("");
			setShowGoogle(false);
			setShowOpenai(false);
			const fresh = await apiGet<SettingsResponse>("/api/settings");
			setStatus(fresh);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Failed to save");
		} finally {
			setSaving(false);
		}
	}

	async function savePreferences() {
		try {
			await saveSettingsMutation({ defaultReviewCount: defaultCount, autoAnalyze });
			toast.success("Preferences saved");
		} catch {
			toast.error("Failed to save preferences");
		}
	}

	async function resetPreferences() {
		setDefaultCount(DEFAULT_REVIEW_COUNT);
		setAutoAnalyze(DEFAULT_AUTO_ANALYZE);
		await resetSettingsMutation({});
		toast.success("Preferences reset to defaults");
	}

	if (loading) {
		return (
			<div className="flex flex-col items-center gap-3 py-20">
				<Loader2 size={24} className="animate-spin text-primary/60" />
				<p className="font-mono text-sm text-muted-foreground">Loading settings...</p>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-2xl px-4 pt-16 pb-12 sm:px-6 lg:px-8 lg:pt-8">
			<div className="space-y-2">
				<h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					<span className="text-primary">/</span>settings
				</h1>
				<p className="font-mono text-xs text-muted-foreground">
					{"// configure api keys and preferences"}
				</p>
			</div>

			<div className="mt-8 space-y-6">
				{/* ── API Keys ──────────────────────────────── */}
				<section className="overflow-hidden border border-surface-border bg-card">
					<div className="flex items-center gap-2 border-b border-surface-border bg-secondary/50 px-4 py-2.5">
						<Key size={14} className="text-primary" />
						<h2 className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
							API Keys
						</h2>
					</div>

					<div className="divide-y divide-surface-border">
						{/* Google Places */}
						<div className="p-4">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-2">
									<StatusDot ok={status?.google.configured} />
									<label htmlFor="google-key" className="font-mono text-sm text-foreground">
										GOOGLE_PLACES_API_KEY
									</label>
								</div>
								<a
									href="https://console.cloud.google.com/apis/credentials"
									target="_blank"
									rel="noopener noreferrer"
									className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground transition-colors hover:text-primary"
								>
									Get key <ExternalLink size={10} />
								</a>
							</div>
							{status?.google.configured && (
								<p className="mt-1 font-mono text-[11px] text-muted-foreground">
									Current: {status.google.masked}
								</p>
							)}
							<div className="relative mt-2">
								<Input
									id="google-key"
									type={showGoogle ? "text" : "password"}
									value={googleKey}
									onChange={(e) => setGoogleKey(e.target.value)}
									placeholder={
										status?.google.configured
											? "Enter new key to replace..."
											: "Paste your Google Places API key..."
									}
									className="pr-9 font-mono text-xs"
								/>
								<button
									type="button"
									onClick={() => setShowGoogle(!showGoogle)}
									className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground/50 hover:text-muted-foreground"
								>
									{showGoogle ? <EyeOff size={14} /> : <Eye size={14} />}
								</button>
							</div>
							<p className="mt-1.5 font-mono text-[10px] text-muted-foreground/60">
								Enable &quot;Places API (New)&quot; in your Google Cloud project. Set restriction to
								&quot;None&quot; or &quot;IP addresses&quot;.
							</p>
						</div>

						{/* OpenAI */}
						<div className="p-4">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-2">
									<StatusDot ok={status?.openai.configured} />
									<label htmlFor="openai-key" className="font-mono text-sm text-foreground">
										OPENAI_API_KEY
									</label>
								</div>
								<a
									href="https://platform.openai.com/api-keys"
									target="_blank"
									rel="noopener noreferrer"
									className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground transition-colors hover:text-primary"
								>
									Get key <ExternalLink size={10} />
								</a>
							</div>
							{status?.openai.configured && (
								<p className="mt-1 font-mono text-[11px] text-muted-foreground">
									Current: {status.openai.masked}
								</p>
							)}
							<div className="relative mt-2">
								<Input
									id="openai-key"
									type={showOpenai ? "text" : "password"}
									value={openaiKey}
									onChange={(e) => setOpenaiKey(e.target.value)}
									placeholder={
										status?.openai.configured
											? "Enter new key to replace..."
											: "Paste your OpenAI API key..."
									}
									className="pr-9 font-mono text-xs"
								/>
								<button
									type="button"
									onClick={() => setShowOpenai(!showOpenai)}
									className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground/50 hover:text-muted-foreground"
								>
									{showOpenai ? <EyeOff size={14} /> : <Eye size={14} />}
								</button>
							</div>
							<p className="mt-1.5 font-mono text-[10px] text-muted-foreground/60">
								Used for review analysis and generation. GPT-4o-mini is the default model.
							</p>
						</div>
					</div>

					<div className="border-t border-surface-border bg-secondary/30 px-4 py-3">
						<Button
							onClick={saveApiKeys}
							disabled={saving || (!googleKey.trim() && !openaiKey.trim())}
							className="gap-2"
						>
							{saving ? (
								<>
									<Loader2 size={14} className="animate-spin" />
									Saving...
								</>
							) : (
								<>
									<Save size={14} />
									Save API Keys
								</>
							)}
						</Button>
						<p className="mt-2 font-mono text-[10px] text-muted-foreground/50">
							Keys are written to .env.local and take effect immediately. No restart needed.
						</p>
					</div>
				</section>

				{/* ── Preferences ───────────────────────────── */}
				<section className="overflow-hidden border border-surface-border bg-card">
					<div className="flex items-center gap-2 border-b border-surface-border bg-secondary/50 px-4 py-2.5">
						<Sliders size={14} className="text-primary" />
						<h2 className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
							Preferences
						</h2>
					</div>

					<div className="space-y-4 p-4">
						{/* Default review count */}
						<div className="space-y-1.5">
							<label htmlFor="default-count" className="font-mono text-xs text-foreground">
								Default review count
							</label>
							<div className="flex items-center gap-3">
								<input
									id="default-count"
									type="range"
									min={1}
									max={20}
									value={defaultCount}
									onChange={(e) => setDefaultCount(Number(e.target.value))}
									className="h-1.5 w-full max-w-48 cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
								/>
								<span className="w-6 text-center font-mono text-sm font-bold tabular-nums text-foreground">
									{defaultCount}
								</span>
							</div>
							<p className="font-mono text-[10px] text-muted-foreground/60">
								Number of reviews generated per batch by default.
							</p>
						</div>

						{/* Auto-analyze */}
						<div className="flex items-center justify-between">
							<div>
								<p className="font-mono text-xs text-foreground">Auto-analyze reviews</p>
								<p className="font-mono text-[10px] text-muted-foreground/60">
									Automatically extract topics when opening a business.
								</p>
							</div>
							<button
								type="button"
								onClick={() => setAutoAnalyze(!autoAnalyze)}
								className={cn(
									"relative h-5 w-9 cursor-pointer rounded-full transition-colors duration-200",
									autoAnalyze ? "bg-primary" : "bg-secondary",
								)}
							>
								<span
									className={cn(
										"absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-card transition-transform duration-200",
										autoAnalyze && "translate-x-4",
									)}
								/>
							</button>
						</div>
					</div>

					<div className="flex items-center gap-2 border-t border-surface-border bg-secondary/30 px-4 py-3">
						<Button onClick={savePreferences} className="gap-2">
							<Save size={14} />
							Save Preferences
						</Button>
						<Button variant="outline" onClick={resetPreferences} className="gap-2">
							<RotateCcw size={14} />
							Reset
						</Button>
					</div>
				</section>

				{/* ── Info ──────────────────────────────────── */}
				<section className="border border-dashed border-surface-border p-4">
					<p className="font-mono text-[10px] leading-relaxed text-muted-foreground/50">
						Cinco v0.1.0 — Built by ElevenYellow.
						<br />
						API keys are stored in .env.local on the server. On Vercel, configure them in the
						project dashboard under Settings → Environment Variables.
					</p>
				</section>
			</div>
		</div>
	);
}

function StatusDot({ ok }: { ok?: boolean }) {
	return ok ? (
		<Check size={12} className="text-green-500" />
	) : (
		<CircleAlert size={12} className="text-amber" />
	);
}
