import { openAIFetch } from "@/lib/openai-fetch";
import { getRateLimitKey, rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

function sanitize(text: string, maxLength = 200): string {
	return text.replace(/[^\w\s.,!?&'-]/g, "").slice(0, maxLength);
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
				error: "OpenAI API key is missing. Add OPENAI_API_KEY to your .env.local file. Get one at platform.openai.com/api-keys.",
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

	const reviewCount = Math.min(Math.max(Number(count) || 5, 1), 20);
	const safeName = sanitize(placeName);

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
				: "2-4 sentences";

	const toneGuide = preferences?.tones?.length
		? `Focus on these tones: ${preferences.tones.join(", ")}.`
		: "Vary the tones: enthusiastic, grateful, matter-of-fact, warm, casual, professional.";

	const langs = preferences?.languages?.filter((l) => l.language && l.weight > 0) || [];
	let languageGuide = "";
	if (langs.length === 1) {
		languageGuide = `Write all reviews in ${langs[0].language}.`;
	} else if (langs.length > 1) {
		const distribution = langs
			.map((l) => {
				const count = Math.max(1, Math.round((l.weight / 100) * reviewCount));
				return `${count} in ${l.language}`;
			})
			.join(", ");
		languageGuide = `Distribute the ${reviewCount} reviews across languages: ${distribution}. Each review must be written entirely in its assigned language. Add a "language" field to each review object indicating which language it is written in.`;
	}

	try {
		const response = await openAIFetch(apiKey, {
			model: "gpt-4o-mini",
			temperature: 0.9,
			response_format: { type: "json_object" },
			messages: [
				{
					role: "system",
					content: `You generate authentic-sounding review inspiration for a business. Each review must:
- Be written from a unique persona with a distinct voice and tone
- Cover topics similar to the existing positive reviews
- Feel genuinely human-written, not corporate or AI-generated
- Be ${lengthGuide} long
- Have a rating of 4 or 5 stars
- Use natural, conversational language with personality

${toneGuide}
${languageGuide}

Vary the personas significantly: different ages, backgrounds, communication styles.

Return a JSON object with a "reviews" array. Each review object has: "text" (the review), "rating" (4 or 5), "persona" (a realistic first name), "tone" (one-word tone descriptor).`,
				},
				{
					role: "user",
					content: `Generate ${reviewCount} review inspirations for "${safeName}".

${existingReviewTexts ? `Here are existing positive reviews to draw themes from:\n${existingReviewTexts}` : ""}

${topicList ? `Make sure to incorporate these topics across the reviews: ${topicList}` : ""}

Generate ${reviewCount} unique reviews now.`,
				},
			],
		});

		if (!response.ok) {
			const errorData = await response.json();
			const status = response.status;
			console.error("OpenAI generate error:", errorData);
			const openaiMsg = errorData.error?.message || "";
			if (status === 429) {
				return NextResponse.json(
					{
						error: `OpenAI rate limit hit (429) after retries. Your API key may have exceeded its usage quota or requests-per-minute limit. Check your usage at platform.openai.com/usage. ${openaiMsg}`,
					},
					{ status: 429 },
				);
			}
			if (status === 401) {
				return NextResponse.json(
					{
						error: `OpenAI API key is invalid or expired (401). Generate a new key at platform.openai.com/api-keys and update OPENAI_API_KEY in .env.local.`,
					},
					{ status },
				);
			}
			return NextResponse.json(
				{
					error: `OpenAI API returned ${status}. ${openaiMsg || "Check your API key and account status at platform.openai.com."}`,
				},
				{ status },
			);
		}

		const data = await response.json();
		const content = data.choices?.[0]?.message?.content;

		let parsed: { reviews?: { text: string; rating: number; persona: string; tone: string }[] };
		try {
			parsed = JSON.parse(content || "{}");
		} catch {
			console.error("Failed to parse AI response:", content);
			return NextResponse.json(
				{
					error: "OpenAI returned malformed JSON — the model response could not be parsed. This is usually transient; try again.",
				},
				{ status: 502 },
			);
		}

		const generatedReviews = (parsed.reviews || []).map((r, i: number) => ({
			id: `gen-${Date.now()}-${i}`,
			text: r.text,
			rating: r.rating || 5,
			persona: r.persona || "Anonymous",
			tone: r.tone || "friendly",
		}));

		return NextResponse.json({ reviews: generatedReviews });
	} catch (err) {
		console.error("Review generation error:", err);
		const msg = err instanceof Error ? err.message : String(err);
		return NextResponse.json(
			{
				error: `Network error calling OpenAI API — could not reach the server. ${msg}`,
			},
			{ status: 500 },
		);
	}
}
