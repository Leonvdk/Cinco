"use client";

import { cn } from "@/lib/utils";
import { useAuthActions } from "@convex-dev/auth/react";
import { ChevronsLeft, ChevronsRight, LogOut, Menu, Search, Settings, Users, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const navItems: {
	href: string;
	label: string;
	icon: LucideIcon;
}[] = [
	{ href: "/", label: "/search", icon: Search },
	{ href: "/contacts", label: "/contacts", icon: Users },
];

function RadarPing() {
	return (
		<div
			className="relative mx-auto my-4 h-12 w-12 overflow-hidden rounded-full border border-amber-dim"
			aria-hidden="true"
		>
			<div className="absolute top-1/2 left-1/2 h-0.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber shadow-[0_0_4px_var(--color-amber)]" />
			<div className="absolute top-0 left-1/2 h-1/2 w-1/2 origin-bottom-left animate-[radar-sweep_3s_linear_infinite] bg-gradient-to-t from-[rgba(255,140,0,0.3)] to-transparent" />
			<div className="absolute inset-[25%] rounded-full border border-[rgba(255,140,0,0.1)]" />
			<div className="absolute inset-[10%] rounded-full border border-[rgba(255,140,0,0.1)]" />
		</div>
	);
}

function Timestamp() {
	const [time, setTime] = useState("");

	useEffect(() => {
		function update() {
			const now = new Date();
			const pad = (n: number) => String(n).padStart(2, "0");
			setTime(
				`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
			);
		}
		update();
		const interval = setInterval(update, 1000);
		return () => clearInterval(interval);
	}, []);

	return <div className="font-mono text-xs text-muted-foreground">{time}</div>;
}

export function Sidebar() {
	const pathname = usePathname();
	const router = useRouter();
	const { signOut } = useAuthActions();
	const [mobileOpen, setMobileOpen] = useState(false);
	const [collapsed, setCollapsed] = useState(false);

	useEffect(() => {
		try {
			const saved = localStorage.getItem("sidebar-collapsed");
			if (saved === "true") setCollapsed(true);
		} catch {
			/* localStorage unavailable */
		}
	}, []);

	function toggleCollapsed() {
		const next = !collapsed;
		setCollapsed(next);
		try {
			localStorage.setItem("sidebar-collapsed", String(next));
		} catch {
			/* localStorage unavailable */
		}
	}

	return (
		<>
			{/* Mobile toggle */}
			<button
				type="button"
				className="fixed top-4 left-4 z-50 flex h-11 w-11 cursor-pointer items-center justify-center border border-surface-border bg-card lg:hidden"
				onClick={() => setMobileOpen(!mobileOpen)}
				aria-label={mobileOpen ? "Close menu" : "Open menu"}
			>
				{mobileOpen ? (
					<X size={20} className="text-primary" />
				) : (
					<Menu size={20} className="text-primary" />
				)}
			</button>

			{/* Mobile overlay */}
			{mobileOpen && (
				<div
					className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
					onClick={() => setMobileOpen(false)}
					onKeyDown={(e) => {
						if (e.key === "Escape") setMobileOpen(false);
					}}
				/>
			)}

			<aside
				className={cn(
					"fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
					mobileOpen ? "translate-x-0" : "-translate-x-full",
					collapsed && "lg:w-[60px]",
				)}
			>
				{/* Amber accent line on right edge */}
				<div
					className="pointer-events-none absolute top-0 right-0 bottom-0 w-0.5 opacity-50"
					style={{
						background:
							"linear-gradient(to bottom, transparent, #7a4400, #ff8c00, #7a4400, transparent)",
					}}
					aria-hidden="true"
				/>

				{/* Logo */}
				<div
					className={cn(
						"relative flex h-14 items-center gap-2.5 px-5",
						collapsed && "lg:justify-center lg:gap-0 lg:px-0",
					)}
				>
					<span
						className={cn(
							"font-display font-bold tracking-[0.15em] text-primary text-neon-glow",
							collapsed ? "lg:text-[1.25rem]" : "text-[1.75rem]",
						)}
					>
						<span className={cn(collapsed && "lg:hidden")}>CINCO</span>
						<span className={cn("hidden", collapsed && "lg:inline")}>5</span>
						<span className="animate-[cursor-blink_1s_steps(1)_infinite] text-amber-light">_</span>
					</span>
				</div>

				{/* Navigation */}
				<nav className={cn("flex-1 px-2 pt-2", collapsed && "lg:px-1.5")}>
					<div
						className={cn(
							"mb-2 px-2 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground",
							collapsed && "lg:hidden",
						)}
					>
						{"// directory"}
					</div>
					<ul className="space-y-0.5">
						{navItems.map((item) => {
							const isActive =
								item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
							return (
								<li key={item.href} className="group/nav relative">
									<Link
										href={item.href}
										onClick={() => setMobileOpen(false)}
										className={cn(
											"flex min-h-[44px] cursor-pointer items-center gap-2 px-3 py-2 font-mono text-[0.9rem] transition-all duration-150",
											collapsed && "lg:justify-center lg:gap-0 lg:px-0 lg:py-2.5",
											isActive
												? "border-l-2 border-primary bg-[rgba(255,140,0,0.08)] text-primary"
												: "border-l-2 border-transparent text-muted-foreground hover:bg-[rgba(255,140,0,0.06)] hover:text-foreground",
										)}
									>
										{/* Expanded: show > prefix */}
										<span className={cn("font-bold text-amber-dim", collapsed && "lg:hidden")}>
											&gt;
										</span>
										{/* Expanded: show label text */}
										<span className={cn("whitespace-nowrap", collapsed && "lg:hidden")}>
											{item.label}
										</span>
										{/* Collapsed: show icon */}
										<item.icon
											size={18}
											className={cn("hidden shrink-0", collapsed && "lg:block")}
										/>
									</Link>

									{/* Tooltip on hover when collapsed */}
									<div
										className={cn(
											"pointer-events-none absolute left-full top-1/2 z-50 ml-2 hidden -translate-y-1/2 items-center opacity-0 transition-opacity duration-150 group-hover/nav:opacity-100",
											collapsed && "lg:flex",
										)}
									>
										<div className="absolute top-1/2 right-full -translate-y-1/2 border-[5px] border-transparent border-r-foreground" />
										<div className="bg-foreground px-2.5 py-1.5 font-mono text-xs font-medium text-background shadow-lg">
											{item.label}
										</div>
									</div>
								</li>
							);
						})}
					</ul>
				</nav>

				{/* Settings — just above radar */}
				<div className={cn("px-2", collapsed && "lg:px-1.5")}>
					<div className="group/nav relative">
						<Link
							href="/settings"
							onClick={() => setMobileOpen(false)}
							className={cn(
								"flex min-h-[44px] cursor-pointer items-center gap-2 px-3 py-2 font-mono text-[0.9rem] transition-all duration-150",
								collapsed && "lg:justify-center lg:gap-0 lg:px-0 lg:py-2.5",
								pathname === "/settings"
									? "border-l-2 border-primary bg-[rgba(255,140,0,0.08)] text-primary"
									: "border-l-2 border-transparent text-muted-foreground hover:bg-[rgba(255,140,0,0.06)] hover:text-foreground",
							)}
						>
							<span className={cn("font-bold text-amber-dim", collapsed && "lg:hidden")}>&gt;</span>
							<span className={cn("whitespace-nowrap", collapsed && "lg:hidden")}>/settings</span>
							<Settings size={18} className={cn("hidden shrink-0", collapsed && "lg:block")} />
						</Link>

						{/* Tooltip when collapsed */}
						<div
							className={cn(
								"pointer-events-none absolute left-full top-1/2 z-50 ml-2 hidden -translate-y-1/2 items-center opacity-0 transition-opacity duration-150 group-hover/nav:opacity-100",
								collapsed && "lg:flex",
							)}
						>
							<div className="absolute top-1/2 right-full -translate-y-1/2 border-[5px] border-transparent border-r-foreground" />
							<div className="bg-foreground px-2.5 py-1.5 font-mono text-xs font-medium text-background shadow-lg">
								/settings
							</div>
						</div>
					</div>
				</div>

				{/* Radar */}
				<div className={cn(collapsed && "lg:hidden")}>
					<RadarPing />
				</div>

				{/* Footer */}
				<div
					className={cn(
						"border-t border-dashed border-sidebar-border px-3 py-3",
						collapsed && "lg:px-1.5",
					)}
				>
					<p
						className={cn(
							"mb-1 px-2 font-mono text-[0.7rem] uppercase tracking-[0.25em] text-amber-dim",
							collapsed && "lg:hidden",
						)}
					>
						ElevenYellow
					</p>
					<div className={cn("px-2", collapsed && "lg:hidden")}>
						<Timestamp />
					</div>
					{/* Sign out */}
					<button
						type="button"
						onClick={() => signOut().then(() => router.push("/auth"))}
						className={cn(
							"mt-2 hidden w-full cursor-pointer items-center rounded-sm px-2 py-1.5 text-muted-foreground/40 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground lg:flex",
							collapsed ? "justify-center" : "gap-2",
						)}
					>
						<LogOut size={15} />
						<span className={cn("whitespace-nowrap font-mono text-[11px]", collapsed && "lg:hidden")}>
							Sign out
						</span>
					</button>
					<button
						type="button"
						onClick={toggleCollapsed}
						className={cn(
							"mt-2 hidden w-full cursor-pointer items-center rounded-sm px-2 py-1.5 text-muted-foreground/40 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground lg:flex",
							collapsed ? "justify-center" : "gap-2",
						)}
					>
						{collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
						<span
							className={cn("whitespace-nowrap font-mono text-[11px]", collapsed && "lg:hidden")}
						>
							Collapse
						</span>
					</button>
				</div>
			</aside>
		</>
	);
}
