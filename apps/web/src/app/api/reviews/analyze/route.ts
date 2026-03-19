import { openAIFetch } from "@/lib/openai-fetch";
import { getRateLimitKey, rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

function sanitize(text: string, maxLength = 200): string {
	return text.replace(/[^\w\s.,!?&'-]/g, "").slice(0, maxLength);
}

export async function POST(request: Request) {
	const ip = getRateLimitKey(request);
	const limit = rateLimit(`reviews-analyze:${ip}`, 10, 60_000);
	if (!limit.success) {
		return NextResponse.json(
			{
				error: `Rate limited: too many analysis requests. Wait ${Math.ceil(limit.resetIn / 1000)}s before analyzing again. (Limit: 10 requests/min)`,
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

	let body: { placeName?: string; reviews?: { rating: number; text: string }[] };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "Malformed request body — expected JSON with 'placeName' and 'reviews' fields." },
			{ status: 400 },
		);
	}

	const { placeName, reviews } = body;
	if (!reviews || !Array.isArray(reviews) || reviews.length === 0) {
		return NextResponse.json(
			{
				error:
					"No reviews to analyze. The place needs to have Google reviews before topic extraction works.",
			},
			{ status: 400 },
		);
	}

	const positiveReviews = reviews
		.filter((r) => r.rating >= 4 && r.text)
		.map((r) => r.text.slice(0, 800));

	if (positiveReviews.length === 0) {
		return NextResponse.json({ topics: [] });
	}

	const reviewBlock = positiveReviews.join("\n\n---\n\n");
	const reviewCount = positiveReviews.length;
	const safeName = sanitize(placeName || "this business");
	const topicRange = reviewCount >= 10 ? "10-20" : "5-12";

	try {
		const response = await openAIFetch(apiKey, {
			model: "gpt-4o-mini",
			temperature: 0.3,
			response_format: { type: "json_object" },
			messages: [
				{
					role: "system",
					content: `You extract key positive topics and themes from customer reviews. Return a JSON object with a "topics" array of short topic strings (2-4 words each). Focus on specific, actionable themes that someone could write about in their own review. Extract ${topicRange} topics. Group similar themes together — avoid duplicates or near-duplicates.`,
				},
				{
					role: "user",
					content: `Extract the key positive topics from these ${reviewCount} reviews for "${safeName}":\n\n${reviewBlock}`,
				},
			],
		});

		if (!response.ok) {
			const errorData = await response.json();
			const status = response.status;
			console.error("OpenAI analyze error:", errorData);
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

		let parsed: { topics?: string[] };
		try {
			parsed = JSON.parse(content || "{}");
		} catch {
			console.error("Failed to parse AI response:", content);
			return NextResponse.json(
				{
					error:
						"OpenAI returned malformed JSON — the model response could not be parsed. This is usually transient; try again.",
				},
				{ status: 502 },
			);
		}

		return NextResponse.json({
			topics: (parsed.topics || []).filter((t): t is string => typeof t === "string"),
		});
	} catch (err) {
		console.error("Review analysis error:", err);
		const msg = err instanceof Error ? err.message : String(err);
		return NextResponse.json(
			{
				error: `Network error calling OpenAI API — could not reach the server. ${msg}`,
			},
			{ status: 500 },
		);
	}
}
