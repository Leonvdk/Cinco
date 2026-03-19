"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useContacts } from "@/lib/hooks/use-contacts";
import { cn } from "@/lib/utils";
import { Check, Edit3, Plus, Send, StickyNote, Trash2, Users, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function ContactsPage() {
	const { contacts, addContact, updateContact, deleteContact, mounted } = useContacts();

	const [showAdd, setShowAdd] = useState(false);
	const [newName, setNewName] = useState("");
	const [newTelegram, setNewTelegram] = useState("");
	const [newNotes, setNewNotes] = useState("");

	const [editingId, setEditingId] = useState<string | null>(null);
	const [editName, setEditName] = useState("");
	const [editTelegram, setEditTelegram] = useState("");
	const [editNotes, setEditNotes] = useState("");

	const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

	function handleAdd() {
		if (!newName.trim() || !newTelegram.trim()) return;
		addContact({
			name: newName.trim(),
			telegramUsername: newTelegram.trim().replace(/^@/, ""),
			notes: newNotes.trim() || undefined,
		});
		setNewName("");
		setNewTelegram("");
		setNewNotes("");
		setShowAdd(false);
		toast.success(`Added ${newName.trim()}`);
	}

	function handleDelete(id: string, name: string) {
		if (confirmDeleteId === id) {
			deleteContact(id);
			setConfirmDeleteId(null);
			toast.success(`Deleted ${name}`);
		} else {
			setConfirmDeleteId(id);
			setTimeout(() => setConfirmDeleteId(null), 3000);
		}
	}

	function startEdit(contact: {
		id: string;
		name: string;
		telegramUsername: string;
		notes?: string;
	}) {
		setEditingId(contact.id);
		setEditName(contact.name);
		setEditTelegram(contact.telegramUsername);
		setEditNotes(contact.notes || "");
	}

	function saveEdit() {
		if (!editingId || !editName.trim() || !editTelegram.trim()) return;
		updateContact(editingId, {
			name: editName.trim(),
			telegramUsername: editTelegram.trim().replace(/^@/, ""),
			notes: editNotes.trim() || undefined,
		});
		setEditingId(null);
		toast.success("Contact updated");
	}

	function getTelegramUrl(username: string) {
		return `https://t.me/${username}`;
	}

	if (!mounted) {
		return (
			<div className="mx-auto max-w-3xl px-4 pt-16 pb-8 sm:px-6 lg:px-8 lg:pt-8">
				<div className="h-8 w-48 animate-pulse bg-secondary" />
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-3xl px-4 pt-16 pb-8 sm:px-6 lg:px-8 lg:pt-8">
			<div className="mb-8 flex items-start justify-between">
				<div className="space-y-1">
					<h1
						className="stagger-fade-up font-display text-[clamp(1.5rem,4vw,2.25rem)] tracking-[0.08em] text-primary text-neon-glow"
						style={{ "--stagger-index": 0 } as React.CSSProperties}
					>
						CONTACTS
					</h1>
					<p
						className="stagger-fade-up font-mono text-[0.8rem] uppercase tracking-[0.15em] text-muted-foreground"
						style={{ "--stagger-index": 1 } as React.CSSProperties}
					>
						Secure contacts — Telegram routing enabled
					</p>
				</div>
				<Button
					onClick={() => setShowAdd(!showAdd)}
					className="stagger-fade-up shrink-0"
					style={{ "--stagger-index": 1 } as React.CSSProperties}
				>
					{showAdd ? (
						<>
							<X size={16} /> Cancel
						</>
					) : (
						<>
							<Plus size={16} /> Add Contact
						</>
					)}
				</Button>
			</div>

			{/* Add contact form */}
			{showAdd && (
				<div className="mb-6 animate-fade-up border border-primary/30 bg-card p-5 neon-border-glow">
					<h3 className="mb-4 font-mono text-[0.85rem] font-bold uppercase tracking-[0.1em] text-primary">
						New Contact
					</h3>
					<div className="space-y-3">
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="space-y-1.5">
								<label
									htmlFor="new-name"
									className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-muted-foreground"
								>
									Name
								</label>
								<Input
									id="new-name"
									value={newName}
									onChange={(e) => setNewName(e.target.value)}
									placeholder="John Smith"
								/>
							</div>
							<div className="space-y-1.5">
								<label
									htmlFor="new-telegram"
									className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-muted-foreground"
								>
									Telegram Handle
								</label>
								<Input
									id="new-telegram"
									value={newTelegram}
									onChange={(e) => setNewTelegram(e.target.value)}
									placeholder="@username"
								/>
							</div>
						</div>
						<div className="space-y-1.5">
							<label
								htmlFor="new-notes"
								className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-muted-foreground"
							>
								Notes (optional)
							</label>
							<Input
								id="new-notes"
								value={newNotes}
								onChange={(e) => setNewNotes(e.target.value)}
								placeholder="Any notes about this contact..."
							/>
						</div>
						<div className="flex justify-end">
							<Button onClick={handleAdd} disabled={!newName.trim() || !newTelegram.trim()}>
								<Plus size={16} />
								Add Contact
							</Button>
						</div>
					</div>
				</div>
			)}

			{/* Contact list */}
			{contacts.length > 0 ? (
				<div className="space-y-2">
					{contacts.map((contact, index) => (
						<div
							key={contact.id}
							className="stagger-fade-up group border border-surface-border bg-card transition-all hover:border-amber-dim hover:bg-[rgba(255,140,0,0.04)]"
							style={{ "--stagger-index": index + 2 } as React.CSSProperties}
						>
							{editingId === contact.id ? (
								<div className="space-y-3 p-4">
									<div className="grid gap-3 sm:grid-cols-2">
										<Input
											value={editName}
											onChange={(e) => setEditName(e.target.value)}
											placeholder="Name"
										/>
										<Input
											value={editTelegram}
											onChange={(e) => setEditTelegram(e.target.value)}
											placeholder="@username"
										/>
									</div>
									<Input
										value={editNotes}
										onChange={(e) => setEditNotes(e.target.value)}
										placeholder="Notes (optional)"
									/>
									<div className="flex justify-end gap-2">
										<Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
											<X size={14} />
											Cancel
										</Button>
										<Button
											size="sm"
											onClick={saveEdit}
											disabled={!editName.trim() || !editTelegram.trim()}
										>
											<Check size={14} />
											Save
										</Button>
									</div>
								</div>
							) : (
								<div className="flex min-h-[56px] items-center gap-4 px-4 py-3">
									<div className="flex h-10 w-10 shrink-0 items-center justify-center border border-surface-border bg-[rgba(255,140,0,0.08)] font-display text-[0.7rem] text-primary">
										{contact.name.charAt(0).toUpperCase()}
									</div>
									<div className="min-w-0 flex-1">
										<h4 className="font-sans text-[1rem] text-foreground">{contact.name}</h4>
										<p className="font-mono text-[0.7rem] text-muted-foreground">
											@{contact.telegramUsername}
										</p>
										{contact.notes && (
											<p className="mt-0.5 flex items-center gap-1 font-mono text-[0.65rem] text-muted-foreground/70">
												<StickyNote size={10} />
												{contact.notes}
											</p>
										)}
									</div>
									<div className="flex items-center gap-1">
										<a
											href={getTelegramUrl(contact.telegramUsername)}
											target="_blank"
											rel="noopener noreferrer"
											className="flex h-9 w-9 cursor-pointer items-center justify-center transition-colors hover:text-primary"
											title="Open in Telegram"
										>
											<Send size={16} className="text-electric" />
										</a>
										<button
											type="button"
											onClick={() => startEdit(contact)}
											className="flex h-9 w-9 cursor-pointer items-center justify-center text-muted-foreground transition-all hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100"
											title="Edit contact"
										>
											<Edit3 size={14} />
										</button>
										<button
											type="button"
											onClick={() => handleDelete(contact.id, contact.name)}
											className={cn(
												"flex h-9 cursor-pointer items-center justify-center transition-all",
												confirmDeleteId === contact.id
													? "w-auto gap-1 bg-crimson/10 px-2.5 text-crimson"
													: "w-9 text-muted-foreground hover:text-crimson sm:opacity-0 sm:group-hover:opacity-100",
											)}
											title={
												confirmDeleteId === contact.id ? "Click again to confirm" : "Delete contact"
											}
										>
											<Trash2 size={14} />
											{confirmDeleteId === contact.id && (
												<span className="font-mono text-[0.65rem] font-medium">Confirm?</span>
											)}
										</button>
									</div>
								</div>
							)}
						</div>
					))}
				</div>
			) : (
				<div className="flex flex-col items-center gap-4 border border-dashed border-surface-border py-16 text-center">
					<div className="flex h-16 w-16 items-center justify-center border border-surface-border bg-[rgba(255,140,0,0.05)]">
						<Users size={28} className="text-primary/40" />
					</div>
					<div className="space-y-1">
						<p className="font-mono text-[0.85rem] text-foreground/60">No contacts registered</p>
						<p className="font-mono text-[0.7rem] text-muted-foreground">
							Add contacts to route generated reviews via Telegram.
						</p>
					</div>
				</div>
			)}
		</div>
	);
}
