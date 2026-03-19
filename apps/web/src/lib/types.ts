export interface Place {
	placeId: string;
	name: string;
	address: string;
	rating?: number;
	totalReviews?: number;
	types?: string[];
}

export interface Review {
	author: string;
	rating: number;
	text: string;
	time: string;
	date?: string;
	profilePhotoUrl?: string;
}

export interface PlaceDetails extends Place {
	reviews: Review[];
	website?: string;
	phone?: string;
	googleMapsUri?: string;
}

export interface SavedTopicEntry {
	placeId: string;
	topics: Topic[];
	updatedAt: number;
}

export interface GeneratedReview {
	id: string;
	text: string;
	rating: number;
	persona: string;
	tone: string;
}

export interface Contact {
	id: string;
	name: string;
	telegramUsername: string;
	notes?: string;
}

export interface Topic {
	id: string;
	label: string;
	source: "extracted" | "custom";
}

export interface LanguageWeight {
	language: string;
	weight: number;
}

export interface GenerationPreferences {
	tones: string[];
	length: "short" | "medium" | "detailed" | "variable";
	languages: LanguageWeight[];
	emptyReviewPercent: number;
}

export interface GenerationSession {
	id: string;
	placeId: string;
	placeName: string;
	topics: Topic[];
	reviews: GeneratedReview[];
	preferences: GenerationPreferences;
	createdAt: number;
}

export interface BookmarkedPlace {
	placeId: string;
	name: string;
	address: string;
	rating?: number;
	totalReviews?: number;
	bookmarkedAt: number;
}
