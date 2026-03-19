import { NextResponse } from "next/server";

export async function GET() {
	return NextResponse.json({
		google: !!process.env.GOOGLE_PLACES_API_KEY,
		openai: !!process.env.OPENAI_API_KEY,
	});
}
