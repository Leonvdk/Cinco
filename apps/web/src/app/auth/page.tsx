"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAuthActions } from "@convex-dev/auth/react";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

type Mode = "signIn" | "signUp";

export default function AuthPage() {
	const { signIn } = useAuthActions();
	const router = useRouter();

	const [mode, setMode] = useState<Mode>("signIn");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [name, setName] = useState("");
	const [loading, setLoading] = useState(false);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!email.trim() || !password.trim()) {
			toast.error("Email and password are required");
			return;
		}
		setLoading(true);
		try {
			const params: Record<string, string> = { email: email.trim(), password, flow: mode };
			if (name.trim()) params.name = name.trim();
			await signIn("password", params);
			router.push("/");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Authentication failed");
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="flex min-h-dvh items-center justify-center px-4">
			<div className="w-full max-w-sm">
				{/* Header */}
				<div className="mb-8 text-center">
					<h1 className="font-display text-4xl font-bold text-primary">CINCO</h1>
					<p className="mt-1 font-mono text-xs text-muted-foreground">
						{"// AI-powered review intelligence"}
					</p>
				</div>

				{/* Card */}
				<div className="border border-surface-border bg-card">
					{/* Mode tabs */}
					<div className="flex border-b border-surface-border">
						{(["signIn", "signUp"] as const).map((m) => (
							<button
								key={m}
								type="button"
								onClick={() => setMode(m)}
								className={cn(
									"flex-1 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors",
									mode === m
										? "bg-secondary/60 text-primary"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								{m === "signIn" ? "Sign In" : "Sign Up"}
							</button>
						))}
					</div>

					{/* Form */}
					<form onSubmit={handleSubmit} className="space-y-3 p-5">
						{mode === "signUp" && (
							<div className="space-y-1">
								<label htmlFor="name" className="font-mono text-[11px] text-muted-foreground">
									NAME (optional)
								</label>
								<Input
									id="name"
									type="text"
									value={name}
									onChange={(e) => setName(e.target.value)}
									placeholder="Your name"
									className="font-mono text-sm"
									autoComplete="name"
								/>
							</div>
						)}

						<div className="space-y-1">
							<label htmlFor="email" className="font-mono text-[11px] text-muted-foreground">
								EMAIL
							</label>
							<Input
								id="email"
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								placeholder="operator@example.com"
								required
								className="font-mono text-sm"
								autoComplete="email"
							/>
						</div>

						<div className="space-y-1">
							<label htmlFor="password" className="font-mono text-[11px] text-muted-foreground">
								PASSWORD
							</label>
							<Input
								id="password"
								type="password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								placeholder="••••••••"
								required
								className="font-mono text-sm"
								autoComplete={mode === "signIn" ? "current-password" : "new-password"}
							/>
						</div>

						<Button type="submit" disabled={loading} className="mt-4 w-full gap-2">
							{loading ? (
								<Loader2 size={14} className="animate-spin" />
							) : mode === "signIn" ? (
								<LogIn size={14} />
							) : (
								<UserPlus size={14} />
							)}
							{loading ? "Working..." : mode === "signIn" ? "Sign In" : "Create Account"}
						</Button>
					</form>
				</div>

				<p className="mt-4 text-center font-mono text-[10px] text-muted-foreground/40">
					Cinco v0.1.0 — ElevenYellow
				</p>
			</div>
		</div>
	);
}
