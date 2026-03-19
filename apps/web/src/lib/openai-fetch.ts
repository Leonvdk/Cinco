const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1500;

export async function openAIFetch(
	apiKey: string,
	body: Record<string, unknown>,
): Promise<Response> {
	let lastResponse: Response | null = null;

	for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
		const response = await fetch("https://api.openai.com/v1/chat/completions", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${apiKey}`,
			},
			body: JSON.stringify(body),
		});

		if (response.status !== 429) {
			return response;
		}

		lastResponse = response;

		if (attempt < MAX_RETRIES) {
			const retryAfter = response.headers.get("retry-after");
			const delay = retryAfter
				? Math.min(Number(retryAfter) * 1000, 30_000)
				: BASE_DELAY_MS * 2 ** attempt;
			await new Promise((resolve) => setTimeout(resolve, delay));
		}
	}

	return lastResponse!;
}
