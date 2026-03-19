import { cn } from "@/lib/utils";
import { Star } from "lucide-react";

interface StarRatingProps {
	rating: number;
	size?: number;
	className?: string;
}

export function StarRating({ rating, size = 16, className }: StarRatingProps) {
	return (
		<div
			className={cn("flex items-center gap-0.5", className)}
			role="img"
			aria-label={`${rating} out of 5 stars`}
		>
			{[1, 2, 3, 4, 5].map((star) => (
				<Star
					key={star}
					size={size}
					className={cn(
						star <= Math.round(rating)
							? "fill-primary text-primary"
							: "fill-star-empty text-star-empty",
					)}
				/>
			))}
		</div>
	);
}
