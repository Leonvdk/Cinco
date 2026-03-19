const requests = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
	key: string,
	limit: number,
	windowMs: number,
): { success: boolean; remaining: number; resetIn: number } {
	const now = Date.now();
	const record = requests.get(key);

	if (!record || now > record.resetAt) {
		requests.set(key, { count: 1, resetAt: now + windowMs });
		return { success: true, remaining: limit - 1, resetIn: windowMs };
	}

	if (record.count >= limit) {
		return { success: false, remaining: 0, resetIn: record.resetAt - now };
	}

	record.count++;
	return { success: true, remaining: limit - record.count, resetIn: record.resetAt - now };
}

export function getRateLimitKey(request: Request): string {
	const forwarded = request.headers.get("x-forwarded-for");
	return forwarded?.split(",")[0]?.trim() || "anonymous";
}

setInterval(() => {
	const now = Date.now();
	for (const [key, record] of requests) {
		if (now > record.resetAt) requests.delete(key);
	}
}, 60_000);
