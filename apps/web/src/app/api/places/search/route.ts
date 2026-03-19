import { getRateLimitKey, rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
	const ip = getRateLimitKey(request);
	const limit = rateLimit(`places-search:${ip}`, 30, 60_000);
	if (!limit.success) {
		return NextResponse.json(
			{
				error: `Rate limited: too many search requests. Wait ${Math.ceil(limit.resetIn / 1000)}s before searching again. (Limit: 30 requests/min)`,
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

	let body: { query?: string };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "Malformed request body — expected JSON with a 'query' field." },
			{ status: 400 },
		);
	}

	const query = body.query;
	if (!query || typeof query !== "string") {
		return NextResponse.json(
			{ error: "Search query is empty. Type a business name or location to search." },
			{ status: 400 },
		);
	}

	try {
		const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-Goog-Api-Key": apiKey,
				"X-Goog-FieldMask":
					"places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.types",
			},
			body: JSON.stringify({ textQuery: query, languageCode: "en" }),
		});

		if (!response.ok) {
			const errorData = await response.json();
			console.error("Google Places search error:", errorData);
			const googleMsg = errorData.error?.message || "";
			const status = response.status;
			if (status === 403) {
				return NextResponse.json(
					{
						error: `Google Places API access denied (403). Your API key may lack permissions or the Places API (New) is not enabled. Google says: "${googleMsg}"`,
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
		const places = (data.places || []).map(
			(place: {
				id: string;
				displayName?: { text: string };
				formattedAddress?: string;
				rating?: number;
				userRatingCount?: number;
				types?: string[];
			}) => ({
				placeId: place.id,
				name: place.displayName?.text || "Unknown",
				address: place.formattedAddress || "",
				rating: place.rating,
				totalReviews: place.userRatingCount,
				types: place.types || [],
			}),
		);

		return NextResponse.json({ places });
	} catch (err) {
		console.error("Places search error:", err);
		const msg = err instanceof Error ? err.message : String(err);
		return NextResponse.json(
			{
				error: `Network error calling Google Places API — could not reach the server. ${msg}`,
			},
			{ status: 500 },
		);
	}
}
