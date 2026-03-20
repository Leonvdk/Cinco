import { api } from "@/../convex/_generated/api";
import { getRateLimitKey, rateLimit } from "@/lib/rate-limit";
import { ConvexHttpClient } from "convex/browser";
import { NextResponse } from "next/server";

interface V1Review {
	rating: number;
	text?: { text: string };
	authorAttribution?: { displayName: string; photoUri: string };
	relativePublishTimeDescription?: string;
}

interface LegacyReview {
	author_name?: string;
	rating: number;
	text?: string;
	relative_time_description?: string;
	time?: number;
	profile_photo_url?: string;
}

function mapV1Review(review: V1Review) {
	return {
		author: review.authorAttribution?.displayName || "Anonymous",
		rating: review.rating,
		text: review.text?.text || "",
		time: review.relativePublishTimeDescription || "",
		profilePhotoUrl: review.authorAttribution?.photoUri,
	};
}

function mapLegacyReview(review: LegacyReview) {
	return {
		author: review.author_name || "Anonymous",
		rating: review.rating,
		text: review.text || "",
		time: review.relative_time_description || "",
		date: review.time ? new Date(review.time * 1000).toISOString() : undefined,
		profilePhotoUrl: review.profile_photo_url,
	};
}

function deduplicateReviews(reviews: ReturnType<typeof mapV1Review>[]) {
	const seen = new Set<string>();
	return reviews.filter((r) => {
		const key = r.author.toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

function getConvexClient(): ConvexHttpClient | null {
	const url = process.env.NEXT_PUBLIC_CONVEX_URL;
	if (!url) return null;
	return new ConvexHttpClient(url);
}

export async function POST(request: Request) {
	const ip = getRateLimitKey(request);
	const limit = rateLimit(`places-details:${ip}`, 30, 60_000);
	if (!limit.success) {
		return NextResponse.json(
			{
				error: `Rate limited: too many detail requests. Wait ${Math.ceil(limit.resetIn / 1000)}s before loading another place. (Limit: 30 requests/min)`,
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

	let body: { placeId?: string };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "Malformed request body — expected JSON with a 'placeId' field." },
			{ status: 400 },
		);
	}

	const placeId = body.placeId;
	if (!placeId || typeof placeId !== "string") {
		return NextResponse.json(
			{ error: "Missing placeId in request. Select a place from search results first." },
			{ status: 400 },
		);
	}

	// ── Check Convex cache before hitting Google API ──────────────────────
	const convex = getConvexClient();
	if (convex) {
		try {
			const cached = await convex.query(api.placeCache.get, { placeId });
			if (cached) {
				return NextResponse.json({
					placeId: cached.placeId,
					name: cached.name,
					address: cached.address,
					rating: cached.rating,
					totalReviews: cached.totalReviews,
					types: cached.types,
					website: cached.website,
					phone: cached.phone,
					googleMapsUri: cached.googleMapsUri,
					reviews: cached.reviews,
				});
			}
		} catch {
			// Cache miss or Convex unavailable — proceed to fetch from Google
		}
	}

	try {
		const v1Url = `https://places.googleapis.com/v1/places/${placeId}`;
		const legacyUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(placeId)}&fields=reviews&reviews_sort=newest&key=${apiKey}`;

		const [v1Response, legacyResponse] = await Promise.all([
			fetch(v1Url, {
				headers: {
					"X-Goog-Api-Key": apiKey,
					"X-Goog-FieldMask":
						"id,displayName,formattedAddress,rating,userRatingCount,types,reviews,websiteUri,nationalPhoneNumber,googleMapsUri",
				},
			}),
			fetch(legacyUrl).catch(() => null),
		]);

		if (!v1Response.ok) {
			const errorData = await v1Response.json();
			console.error("Google Places details error:", errorData);
			const googleMsg = errorData.error?.message || "";
			const status = v1Response.status;
			if (status === 404) {
				return NextResponse.json(
					{
						error: `Place not found (404). This place may have been removed from Google Maps. Try searching for it again.`,
					},
					{ status },
				);
			}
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

		const place = await v1Response.json();
		const v1Reviews = (place.reviews || []).map(mapV1Review);

		let newestReviews: ReturnType<typeof mapLegacyReview>[] = [];
		if (legacyResponse?.ok) {
			try {
				const legacyData = await legacyResponse.json();
				if (legacyData.status === "OK" && legacyData.result?.reviews) {
					newestReviews = legacyData.result.reviews.map(mapLegacyReview);
				}
			} catch {
				// Legacy API response parsing failed — proceed with v1 reviews only
			}
		}

		const mergedReviews = deduplicateReviews([...v1Reviews, ...newestReviews]);

		const details = {
			placeId: place.id,
			name: place.displayName?.text || "Unknown",
			address: place.formattedAddress || "",
			rating: place.rating,
			totalReviews: place.userRatingCount,
			types: place.types || [],
			website: place.websiteUri,
			phone: place.nationalPhoneNumber,
			googleMapsUri: place.googleMapsUri || undefined,
			reviews: mergedReviews,
		};

		// ── Store in Convex cache asynchronously (fire-and-forget) ────────
		if (convex) {
			convex.mutation(api.placeCache.upsert, details).catch(() => {
				// Non-critical — don't fail the request if cache write fails
			});
		}

		return NextResponse.json(details);
	} catch (err) {
		console.error("Place details error:", err);
		const msg = err instanceof Error ? err.message : String(err);
		return NextResponse.json(
			{
				error: `Network error calling Google Places API — could not reach the server. ${msg}`,
			},
			{ status: 500 },
		);
	}
}
