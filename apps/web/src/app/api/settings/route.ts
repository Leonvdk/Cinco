import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

const ENV_PATH = join(process.cwd(), ".env.local");

function mask(key: string | undefined): string {
	if (!key) return "";
	if (key.length <= 8) return "••••";
	return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export async function GET() {
	const google = process.env.GOOGLE_PLACES_API_KEY || "";
	const openai = process.env.OPENAI_API_KEY || "";

	return NextResponse.json({
		google: { configured: !!google, masked: mask(google) },
		openai: { configured: !!openai, masked: mask(openai) },
	});
}

export async function POST(request: Request) {
	let body: { google?: string; openai?: string };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
	}

	const updates: Record<string, string> = {};
	if (typeof body.google === "string") updates.GOOGLE_PLACES_API_KEY = body.google.trim();
	if (typeof body.openai === "string") updates.OPENAI_API_KEY = body.openai.trim();

	if (Object.keys(updates).length === 0) {
		return NextResponse.json({ error: "No keys provided" }, { status: 400 });
	}

	try {
		let envContent = "";
		try {
			envContent = await readFile(ENV_PATH, "utf-8");
		} catch {
			/* file doesn't exist yet */
		}

		const lines = envContent.split("\n");
		for (const [key, value] of Object.entries(updates)) {
			const idx = lines.findIndex((l) => l.startsWith(`${key}=`) || l.startsWith(`${key} =`));
			const newLine = `${key}=${value}`;
			if (idx >= 0) {
				lines[idx] = newLine;
			} else {
				lines.push(newLine);
			}
			process.env[key] = value;
		}

		const cleaned = `${lines.filter((l) => l.trim() !== "").join("\n")}\n`;
		await writeFile(ENV_PATH, cleaned, "utf-8");

		return NextResponse.json({
			success: true,
			message: "Settings saved. Keys are active immediately.",
		});
	} catch (err) {
		console.error("Failed to write .env.local:", err);
		return NextResponse.json(
			{
				error:
					"Could not write to .env.local. On Vercel, set environment variables in the dashboard instead.",
			},
			{ status: 500 },
		);
	}
}
