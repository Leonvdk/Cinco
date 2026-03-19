import { openAIFetch } from "@/lib/openai-fetch";
import { getRateLimitKey, rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export const maxDuration = 300;

const BATCH_SIZE = 20;
const MAX_CONCURRENT = 5;
const MAX_REVIEWS = 5000;

const EMPTY_REVIEW_PERSONAS = [
	"Alex", "Jordan", "Sam", "Morgan", "Casey", "Riley", "Taylor", "Jamie",
	"Quinn", "Avery", "Robin", "Parker", "Blake", "Drew", "Sky", "River",
	"Dakota", "Finley", "Rowan", "Sage", "Charlie", "Emery", "Harley", "Reese",
	"Hayden", "Phoenix", "Skyler", "Cameron", "Kai", "Ellis", "Tatum", "Lennox",
	"Rory", "Marlowe", "Shiloh", "Arden", "Sutton", "Milan", "Landry", "Dallas",
];

function sanitize(text: string, maxLength = 200): string {
	return text.replace(/[^\w\s.,!?&'-]/g, "").slice(0, maxLength);
}

function shuffle<T>(arr: T[]): T[] {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

function buildSystemPrompt(lengthGuide: string, toneGuide: string, languageGuide: string) {
	return `You generate authentic-sounding review inspiration for a business. Each review must:
- Be written from a unique persona with a distinct voice and tone
- Cover topics similar to the existing positive reviews
- Feel genuinely human-written, not corporate or AI-generated
- Be ${lengthGuide} long
- Have a rating of 4 or 5 stars
- Use natural, conversational language with personality

${toneGuide}
${languageGuide}

Vary the personas significantly: different ages, backgrounds, communication styles.

Return a JSON object with a "reviews" array. Each review object has: "text" (the review), "rating" (4 or 5), "persona" (a realistic first name), "tone" (one-word tone descriptor).`;
}

function buildUserPrompt(batchCount: number, safeName: string, existingReviewTexts: string, topicList: string, batchIndex: number) {
	return `Generate ${batchCount} review inspirations for "${safeName}".

${existingReviewTexts ? `Here are existing positive reviews to draw themes from:\n${existingReviewTexts}` : ""}

${topicList ? `Make sure to incorporate these topics across the reviews: ${topicList}` : ""}

Generate ${batchCount} unique reviews now.${batchIndex > 0 ? ` This is batch ${batchIndex + 1} — make sure all personas and review content differ from typical names.` : ""}`;
}

async function generateBatch(
	apiKey: string,
	systemPrompt: string,
	userPrompt: string,
	batchOffset: number,
): Promise<{ text: string; rating: number; persona: string; tone: string }[]> {
	const response = await openAIFetch(apiKey, {
		model: "gpt-4o-mini",
		temperature: 0.95,
		response_format: { type: "json_object" },
		messages: [
			{ role: "system", content: systemPrompt },
			{ role: "user", content: userPrompt },
		],
	});

	if (!response.ok) {
		const errorData = await response.json();
		const openaiMsg = errorData.error?.message || "";
		throw new Error(`OpenAI ${response.status}: ${openaiMsg}`);
	}

	const data = await response.json();
	const content = data.choices?.[0]?.message?.content;
	const parsed = JSON.parse(content || "{}");
	return (parsed.reviews || []).map((r: { text: string; rating: number; persona: string; tone: string }) => ({
		text: r.text || "",
		rating: r.rating || 5,
		persona: r.persona || `User${batchOffset}`,
		tone: r.tone || "friendly",
	}));
}

export async function POST(request: Request) {
	const ip = getRateLimitKey(request);
	const limit = rateLimit(`reviews-generate:${ip}`, 10, 60_000);
	if (!limit.success) {
		return NextResponse.json(
			{
				error: `Rate limited: too many generation requests. Wait ${Math.ceil(limit.resetIn / 1000)}s before generating again. (Limit: 10 requests/min)`,
			},
			{ status: 429 },
		);
	}

	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) {
		return NextResponse.json(
			{
				error:
					"OpenAI API key is missing. Add OPENAI_API_KEY to your .env.local file. Get one at platform.openai.com/api-keys.",
			},
			{ status: 500 },
		);
	}

	let body: {
		placeName?: string;
		reviews?: { rating: number; text: string }[];
		topics?: string[];
		count?: number;
		preferences?: {
			tones?: string[];
			length?: string;
			languages?: { language: string; weight: number }[];
			emptyReviewPercent?: number;
		};
	};
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "Malformed request body — expected JSON with 'placeName' and 'count' fields." },
			{ status: 400 },
		);
	}

	const { placeName, reviews, topics, count, preferences } = body;

	if (!placeName || !count) {
		return NextResponse.json(
			{ error: "Missing required fields: 'placeName' and 'count' must both be provided." },
			{ status: 400 },
		);
	}

	const reviewCount = Math.min(Math.max(Number(count) || 5, 1), MAX_REVIEWS);
	const safeName = sanitize(placeName);

	const emptyPercent = Math.max(0, Math.min(80, Number(preferences?.emptyReviewPercent) || 0));
	const emptyCount = Math.round((emptyPercent / 100) * reviewCount);
	const textCount = reviewCount - emptyCount;

	const existingReviewTexts = (reviews || [])
		.filter((r) => r.rating >= 4 && r.text)
		.slice(0, 10)
		.map((r) => r.text.slice(0, 500))
		.join("\n---\n");

	const topicList = (topics || []).map((t) => sanitize(t, 50)).join(", ");

	const lengthGuide =
		preferences?.length === "short"
			? "1-2 sentences"
			: preferences?.length === "detailed"
				? "4-6 sentences"
				: preferences?.length === "variable"
					? "a MIX of lengths — some reviews should be very short (1-2 sentences), some medium (2-4 sentences), and some detailed (4-6 sentences). Vary the length naturally across reviews so it feels realistic"
					: "2-4 sentences";

	const toneGuide = preferences?.tones?.length
		? `Focus on these tones: ${preferences.tones.join(", ")}.`
		: "Vary the tones: enthusiastic, grateful, matter-of-fact, warm, casual, professional.";

	const langs = preferences?.languages?.filter((l) => l.language && l.weight > 0) || [];
	let languageGuide = "";
	if (langs.length === 1) {
		languageGuide = `Write all reviews in ${langs[0].language}.`;
	} else if (langs.length > 1) {
		const adjustedCount = textCount > 0 ? textCount : reviewCount;
		const distribution = langs
			.map((l) => {
				const n = Math.max(1, Math.round((l.weight / 100) * adjustedCount));
				return `${n} in ${l.language}`;
			})
			.join(", ");
		languageGuide = `Distribute the ${adjustedCount} reviews across languages: ${distribution}. Each review must be written entirely in its assigned language. Add a "language" field to each review object indicating which language it is written in.`;
	}

	// All-empty shortcut
	if (textCount === 0) {
		const emptyReviews = Array.from({ length: reviewCount }, (_, i) => ({
			id: `gen-${Date.now()}-${i}`,
			text: "",
			rating: Math.random() > 0.3 ? 5 : 4,
			persona: EMPTY_REVIEW_PERSONAS[i % EMPTY_REVIEW_PERSONAS.length],
			tone: "silent",
		}));
		return NextResponse.json({ reviews: emptyReviews });
	}

	const systemPrompt = buildSystemPrompt(lengthGuide, toneGuide, languageGuide);

	// Split into batches of BATCH_SIZE
	const batches: { size: number; index: number }[] = [];
	let remaining = textCount;
	let batchIdx = 0;
	while (remaining > 0) {
		const size = Math.min(remaining, BATCH_SIZE);
		batches.push({ size, index: batchIdx });
		remaining -= size;
		batchIdx++;
	}

	try {
		const allTextReviews: { text: string; rating: number; persona: string; tone: string }[] = [];

		// Process batches with concurrency limit
		for (let i = 0; i < batches.length; i += MAX_CONCURRENT) {
			const chunk = batches.slice(i, i + MAX_CONCURRENT);
			const results = await Promise.all(
				chunk.map((batch) => {
					const userPrompt = buildUserPrompt(batch.size, safeName, existingReviewTexts, topicList, batch.index);
					return generateBatch(apiKey, systemPrompt, userPrompt, batch.index * BATCH_SIZE);
				}),
			);
			for (const batchResult of results) {
				allTextReviews.push(...batchResult);
			}
		}

		const textReviews = allTextReviews.map((r, i) => ({
			id: `gen-${Date.now()}-${i}`,
			text: r.text,
			rating: r.rating,
			persona: r.persona,
			tone: r.tone,
		}));

		const usedPersonas = new Set(textReviews.map((r) => r.persona.toLowerCase()));
		const availablePersonas = EMPTY_REVIEW_PERSONAS.filter(
			(p) => !usedPersonas.has(p.toLowerCase()),
		);
		const emptyReviews = Array.from({ length: emptyCount }, (_, i) => ({
			id: `gen-${Date.now()}-empty-${i}`,
			text: "",
			rating: Math.random() > 0.3 ? 5 : 4,
			persona: availablePersonas[i % availablePersonas.length] || `User${i + 1}`,
			tone: "silent",
		}));

		const finalReviews = shuffle([...textReviews, ...emptyReviews]);

		return NextResponse.json({ reviews: finalReviews });
	} catch (err) {
		console.error("Review generation error:", err);
		const msg = err instanceof Error ? err.message : String(err);

		if (msg.includes("429")) {
			return NextResponse.json(
				{
					error: `OpenAI rate limit hit (429) after retries. Your API key may have exceeded its usage quota or RPM limit. Check platform.openai.com/usage. ${msg}`,
				},
				{ status: 429 },
			);
		}
		if (msg.includes("401")) {
			return NextResponse.json(
				{
					error: `OpenAI API key is invalid or expired (401). Generate a new key at platform.openai.com/api-keys and update OPENAI_API_KEY in .env.local.`,
				},
				{ status: 401 },
			);
		}

		return NextResponse.json(
			{
				error: `Review generation failed. ${msg}`,
			},
			{ status: 500 },
		);
	}
}
