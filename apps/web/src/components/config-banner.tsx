"use client";

import { apiGet } from "@/lib/api";
import { AlertTriangle, X } from "lucide-react";
import { useEffect, useState } from "react";

interface HealthStatus {
	google: boolean;
	openai: boolean;
}

export function ConfigBanner() {
	const [status, setStatus] = useState<HealthStatus | null>(null);
	const [dismissed, setDismissed] = useState(false);

	useEffect(() => {
		apiGet<HealthStatus>("/api/health")
			.then(setStatus)
			.catch(() => {});
	}, []);

	if (!status || dismissed) return null;
	if (status.google && status.openai) return null;

	const missing: { name: string; envVar: string; url: string }[] = [];
	if (!status.google)
		missing.push({
			name: "Google Places",
			envVar: "GOOGLE_PLACES_API_KEY",
			url: "console.cloud.google.com",
		});
	if (!status.openai)
		missing.push({
			name: "OpenAI",
			envVar: "OPENAI_API_KEY",
			url: "platform.openai.com/api-keys",
		});

	return (
		<div className="flex items-center gap-3 border-b border-amber/30 bg-amber/10 px-4 py-2.5 text-sm">
			<AlertTriangle size={16} className="shrink-0 text-amber" />
			<div className="flex-1 text-foreground/80">
				<p className="font-medium">
					Missing API {missing.length > 1 ? "keys" : "key"} — some features won&apos;t work:
				</p>
				<ul className="mt-1 space-y-0.5">
					{missing.map((m) => (
						<li key={m.envVar} className="font-mono text-xs">
							<code className="bg-amber/15 px-1 py-0.5">{m.envVar}</code> → get from{" "}
							<span className="text-primary">{m.url}</span>
						</li>
					))}
				</ul>
				<p className="mt-1 font-mono text-xs text-muted-foreground">
					Add {missing.length > 1 ? "them" : "it"} to{" "}
					<code className="bg-amber/15 px-1 py-0.5">.env.local</code> and restart the dev
					server.
				</p>
			</div>
			<button
				type="button"
				onClick={() => setDismissed(true)}
				className="shrink-0 cursor-pointer p-1 text-foreground/40 hover:text-foreground/70"
			>
				<X size={14} />
			</button>
		</div>
	);
}
