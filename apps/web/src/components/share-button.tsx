"use client";

import { Input } from "@/components/ui/input";
import { useContacts } from "@/lib/hooks/use-contacts";
import type { GeneratedReview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, Plus, Send, UserPlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export function formatReviewsForShare(
	reviews: GeneratedReview[],
	businessName?: string,
	businessUrl?: string,
): string {
	const header = businessName
		? businessUrl
			? `Reviews for ${businessName}\n${businessUrl}`
			: `Reviews for ${businessName}`
		: "";

	const list = reviews || [];
	const body = list
		.map((r, i) => `${i + 1}. ${r.text ? r.text : "- (review without text)"}`)
		.join("\n\n");

	return [header, body].filter(Boolean).join("\n\n");
}

interface ShareButtonProps {
	reviews: GeneratedReview[];
	businessName?: string;
	businessUrl?: string;
	label?: string;
	className?: string;
}

export function ShareButton({ reviews, businessName, businessUrl, label, className }: ShareButtonProps) {
	const { contacts, addContact } = useContacts();
	const [open, setOpen] = useState(false);
	const [addingContact, setAddingContact] = useState(false);
	const [newName, setNewName] = useState("");
	const [newUsername, setNewUsername] = useState("");
	const [justSent, setJustSent] = useState<string | null>(null);
	const ref = useRef<HTMLDivElement>(null);
	const nameInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		function handleClickOutside(e: MouseEvent) {
			if (ref.current && !ref.current.contains(e.target as Node)) {
				setOpen(false);
				setAddingContact(false);
			}
		}
		if (open) document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [open]);

	useEffect(() => {
		if (addingContact) {
			nameInputRef.current?.focus();
		}
	}, [addingContact]);

	const textCount = (reviews || []).length;
	const message = formatReviewsForShare(reviews, businessName, businessUrl);

	function getTelegramUrl(username: string) {
		return `https://t.me/${username}?text=${encodeURIComponent(message)}`;
	}

	function handleContactClick(e: React.MouseEvent<HTMLAnchorElement>, contactId: string) {
		e.preventDefault();
		const url = e.currentTarget.href;
		const telegramTab = window.open(url, "_blank");
		if (telegramTab) {
			setTimeout(() => {
				try {
					telegramTab.close();
				} catch {}
			}, 3000);
		}
		setJustSent(contactId);
		setTimeout(() => {
			setJustSent(null);
			setOpen(false);
			setAddingContact(false);
		}, 600);
	}

	function handleAddContact() {
		const name = newName.trim();
		const username = newUsername.trim().replace(/^@/, "");
		if (!name || !username) {
			toast.error("Name and Telegram username are required");
			return;
		}
		addContact({ name, telegramUsername: username });
		toast.success(`Added ${name}`);
		setNewName("");
		setNewUsername("");
		setAddingContact(false);
	}

	return (
		<div ref={ref} className="relative">
			<button
				type="button"
				onClick={() => setOpen(!open)}
				className={cn(
					"flex h-8 cursor-pointer items-center gap-1.5 px-2.5 font-mono text-[0.65rem] transition-colors",
					"text-electric hover:bg-electric/10",
					className,
				)}
			>
				<Send size={13} />
				{label && <span>{label}</span>}
				{!label && <span className="hidden sm:inline">Share</span>}
			</button>

			{open && (
				<div className="absolute right-0 top-full z-50 mt-2 w-72 animate-fade-in-scale overflow-hidden border border-surface-border bg-card shadow-[0_8px_32px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,140,0,0.06)]">
					{/* Header with Telegram branding */}
					<div className="relative overflow-hidden bg-[#2AABEE]/10 px-4 py-3">
						<div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-[#2AABEE]/5" />
						<div className="relative flex items-center justify-between">
							<div className="flex items-center gap-2.5">
								<div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2AABEE]">
									<Send size={12} className="text-white" />
								</div>
								<div>
									<p className="font-sans text-[0.8rem] font-bold text-foreground">Telegram</p>
									<p className="font-mono text-[0.55rem] text-muted-foreground">
										{textCount} review{textCount !== 1 ? "s" : ""}
										{businessName ? ` · ${businessName}` : ""}
									</p>
								</div>
							</div>
							<button
								type="button"
								onClick={() => {
									setOpen(false);
									setAddingContact(false);
								}}
								className="cursor-pointer rounded-full p-1 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
							>
								<X size={14} />
							</button>
						</div>
					</div>

					{/* Contact list */}
					{contacts.length > 0 && !addingContact && (
						<div className="max-h-52 overflow-y-auto">
							{contacts.map((contact, i) => (
								<a
									key={contact.id}
									href={getTelegramUrl(contact.telegramUsername)}
									target="_blank"
									rel="noopener noreferrer"
									onClick={(e) => handleContactClick(e, contact.id)}
									className="group/contact flex items-center gap-3 border-b border-surface-border/50 px-4 py-2.5 transition-all hover:bg-[#2AABEE]/5"
									style={{
										animationDelay: `${i * 40}ms`,
									}}
								>
									<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2AABEE]/20 to-[#2AABEE]/5 font-display text-[0.6rem] text-[#2AABEE] ring-1 ring-[#2AABEE]/20">
										{contact.name.charAt(0).toUpperCase()}
									</div>
									<div className="min-w-0 flex-1">
										<p className="truncate font-sans text-[0.85rem] text-foreground">
											{contact.name}
										</p>
										<p className="truncate font-mono text-[0.55rem] text-muted-foreground">
											@{contact.telegramUsername}
										</p>
									</div>
									{justSent === contact.id ? (
										<Check size={14} className="shrink-0 text-[#2AABEE]" />
									) : (
										<Send
											size={13}
											className="shrink-0 text-muted-foreground/30 transition-all group-hover/contact:translate-x-0.5 group-hover/contact:text-[#2AABEE]"
										/>
									)}
								</a>
							))}
						</div>
					)}

					{/* Empty state */}
					{contacts.length === 0 && !addingContact && (
						<div className="flex flex-col items-center gap-3 px-4 py-6 text-center">
							<div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
								<Send size={18} className="text-muted-foreground/40" />
							</div>
							<div>
								<p className="font-sans text-[0.85rem] text-foreground/80">No contacts yet</p>
								<p className="mt-0.5 font-mono text-[0.6rem] text-muted-foreground">
									Add a Telegram contact to share reviews
								</p>
							</div>
							<button
								type="button"
								onClick={() => setAddingContact(true)}
								className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2AABEE] px-4 py-2 font-mono text-[0.65rem] font-bold text-white transition-all hover:bg-[#2AABEE]/90 hover:shadow-[0_0_12px_rgba(42,171,238,0.3)]"
							>
								<UserPlus size={12} />
								Add contact
							</button>
						</div>
					)}

					{/* Inline add-contact form */}
					{addingContact && (
						<div className="space-y-2.5 px-4 py-4">
							<p className="font-mono text-[0.6rem] uppercase tracking-widest text-[#2AABEE]">
								New contact
							</p>
							<Input
								ref={nameInputRef}
								value={newName}
								onChange={(e) => setNewName(e.target.value)}
								placeholder="Name"
								className="h-8 text-xs"
								onKeyDown={(e) => {
									if (e.key === "Enter") handleAddContact();
								}}
							/>
							<Input
								value={newUsername}
								onChange={(e) => setNewUsername(e.target.value)}
								placeholder="@username"
								className="h-8 text-xs"
								onKeyDown={(e) => {
									if (e.key === "Enter") handleAddContact();
								}}
							/>
							<div className="flex gap-2 pt-0.5">
								<button
									type="button"
									onClick={handleAddContact}
									disabled={!newName.trim() || !newUsername.trim()}
									className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#2AABEE] py-2 font-mono text-[0.65rem] font-bold text-white transition-all hover:bg-[#2AABEE]/90 disabled:opacity-30"
								>
									<Plus size={12} />
									Add
								</button>
								<button
									type="button"
									onClick={() => setAddingContact(false)}
									className="cursor-pointer px-4 py-2 font-mono text-[0.65rem] text-muted-foreground transition-colors hover:text-foreground"
								>
									Cancel
								</button>
							</div>
						</div>
					)}

					{/* Add more contacts link */}
					{contacts.length > 0 && !addingContact && (
						<button
							type="button"
							onClick={() => setAddingContact(true)}
							className="flex w-full cursor-pointer items-center justify-center gap-1.5 border-t border-surface-border/50 px-4 py-2.5 font-mono text-[0.6rem] text-muted-foreground transition-colors hover:bg-[#2AABEE]/5 hover:text-[#2AABEE]"
						>
							<UserPlus size={11} />
							Add contact
						</button>
					)}
				</div>
			)}
		</div>
	);
}
