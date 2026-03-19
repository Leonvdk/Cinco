export class ApiError extends Error {
	constructor(
		message: string,
		public status: number,
	) {
		super(message);
		this.name = "ApiError";
	}
}

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
	const res = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	const data = await res.json();
	if (!res.ok) throw new ApiError(data.error || "Request failed", res.status);
	return data as T;
}

export async function apiGet<T>(url: string): Promise<T> {
	const res = await fetch(url);
	const data = await res.json();
	if (!res.ok) throw new ApiError(data.error || "Request failed", res.status);
	return data as T;
}
