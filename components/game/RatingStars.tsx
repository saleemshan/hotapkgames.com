import { Stars } from "./Stars";

interface RatingStarsProps {
  rating: number;
  votes?: number;
  size?: "sm" | "md" | "lg";
}

const TEXT_SIZE = { sm: "text-xs", md: "text-sm", lg: "text-lg" } as const;
const STAR_SIZE = { sm: 14, md: 16, lg: 24 } as const;

export function RatingStars({ rating, votes, size = "md" }: RatingStarsProps) {
  // Unrated listings carry 0; show nothing instead of "0 stars".
  if (rating <= 0) return null;

  const fullStars = Math.floor(rating);
  const filled = fullStars + (rating - fullStars >= 0.3 ? 0.5 : 0);

  return (
    <div className={`rating ${TEXT_SIZE[size]}`}>
      <Stars filled={filled} size={STAR_SIZE[size]} />
      <b>{rating}</b>
      {votes !== undefined && <span>({votes.toLocaleString()})</span>}
    </div>
  );
}
