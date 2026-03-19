import { getRateLimitKey, rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
	const ip = getRateLimitKey(request);
	const limit = rateLimit(`places-autocomplete:${ip}`, 60, 60_000);
	if (!limit.success) {
		return NextResponse.json(
			{
				error: `Rate limited: too many autocomplete requests. Wait ${Math.ceil(limit.resetIn / 1000)}s before searching again. (Limit: 60 requests/min)`,
			},
			{ status: 429 },
		);
	}

	const apiKey = process.env.GOOGLE_PLACES_API_KEY;
	if (!apiKey) {
		return NextResponse.json(
			{
				error:
					"Google Places API key is missing. Add GOOGLE_PLACES_API_KEY to your .env.local file. Get one at console.cloud.google.com — enable the 'Places API (New)'.",
			},
			{ status: 500 },
		);
	}

	let body: { input?: string };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "Malformed request body — expected JSON with an 'input' field." },
			{ status: 400 },
		);
	}

	const input = body.input;
	if (!input || typeof input !== "string" || input.trim().length < 2) {
		return NextResponse.json(
			{ error: "Search input must be at least 2 characters." },
			{ status: 400 },
		);
	}

	try {
		const response = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-Goog-Api-Key": apiKey,
			},
			body: JSON.stringify({
				input: input.trim(),
				languageCode: "en",
			}),
		});

		if (!response.ok) {
			const errorData = await response.json();
			console.error("Google Places autocomplete error:", errorData);
			const googleMsg = errorData.error?.message || "";
			const status = response.status;
			if (status === 403) {
				return NextResponse.json(
					{
						error: `Google Places API access denied (403). Your API key may lack permissions or the Places API (New) is not enabled in your GCP project. Google says: "${googleMsg}"`,
					},
					{ status },
				);
			}
			return NextResponse.json(
				{
					error: `Google Places API returned ${status}. ${googleMsg || "Check that your GOOGLE_PLACES_API_KEY is valid and the Places API (New) is enabled."}`,
				},
				{ status },
			);
		}

		const data = await response.json();

		const suggestions = (data.suggestions || [])
			.filter((s: { placePrediction?: unknown }) => s.placePrediction)
			.map(
				(s: {
					placePrediction: {
						placeId: string;
						text?: { text: string };
						structuredFormat?: {
							mainText?: { text: string };
							secondaryText?: { text: string };
						};
					};
				}) => ({
					placeId: s.placePrediction.placeId,
					name:
						s.placePrediction.structuredFormat?.mainText?.text ||
						s.placePrediction.text?.text ||
						"Unknown",
					address: s.placePrediction.structuredFormat?.secondaryText?.text || "",
					description: s.placePrediction.text?.text || "",
				}),
			);

		return NextResponse.json({ suggestions });
	} catch (err) {
		console.error("Places autocomplete error:", err);
		const msg = err instanceof Error ? err.message : String(err);
		return NextResponse.json(
			{
				error: `Network error calling Google Places API — could not reach the server. ${msg}`,
			},
			{ status: 500 },
		);
	}
}
