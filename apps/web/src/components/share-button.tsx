"use client";

import { useContacts } from "@/lib/hooks/use-contacts";
import { cn } from "@/lib/utils";
import { Send, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface ShareButtonProps {
	text: string;
}

export function ShareButton({ text }: ShareButtonProps) {
	const { contacts } = useContacts();
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		function handleClickOutside(e: MouseEvent) {
			if (ref.current && !ref.current.contains(e.target as Node)) {
				setOpen(false);
			}
		}
		if (open) document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [open]);

	function getTelegramUrl(username: string) {
		return `https://t.me/${username}?text=${encodeURIComponent(text)}`;
	}

	return (
		<div ref={ref} className="relative">
			<button
				type="button"
				onClick={() => setOpen(!open)}
				className={cn(
					"flex h-8 items-center gap-1.5 px-2.5 font-mono text-[0.65rem] transition-colors",
					"text-electric hover:bg-electric/10",
				)}
			>
				<Send size={13} />
				<span className="hidden sm:inline">Share</span>
			</button>

			{open && (
				<div className="absolute right-0 top-full z-50 mt-1 w-56 border border-surface-border bg-card shadow-lg">
					<div className="flex items-center justify-between border-b border-dashed border-surface-border px-3 py-2">
						<span className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">
							Send via Telegram
						</span>
						<button
							type="button"
							onClick={() => setOpen(false)}
							className="p-0.5 text-muted-foreground transition-colors hover:text-foreground"
						>
							<X size={12} />
						</button>
					</div>
					{contacts.length === 0 ? (
						<div className="flex flex-col items-center gap-1.5 px-2 py-4 text-center">
							<Users size={20} className="text-muted-foreground/40" />
							<p className="font-mono text-[0.65rem] text-muted-foreground">
								No contacts yet.
								<br />
								Add contacts from the sidebar.
							</p>
						</div>
					) : (
						<div className="max-h-48 space-y-0.5 overflow-y-auto p-1">
							{contacts.map((contact) => (
								<a
									key={contact.id}
									href={getTelegramUrl(contact.telegramUsername)}
									target="_blank"
									rel="noopener noreferrer"
									onClick={() => setOpen(false)}
									className="flex items-center gap-2.5 px-2 py-2 transition-colors hover:bg-[rgba(255,140,0,0.06)]"
								>
									<div className="flex h-7 w-7 shrink-0 items-center justify-center border border-surface-border bg-[rgba(255,140,0,0.08)] font-display text-[0.6rem] text-primary">
										{contact.name.charAt(0).toUpperCase()}
									</div>
									<div className="min-w-0 flex-1">
										<p className="truncate font-sans text-[0.85rem] text-foreground">
											{contact.name}
										</p>
										<p className="truncate font-mono text-[0.6rem] text-muted-foreground">
											@{contact.telegramUsername}
										</p>
									</div>
									<Send size={12} className="shrink-0 text-electric" />
								</a>
							))}
						</div>
					)}
				</div>
			)}
		</div>
	);
}
