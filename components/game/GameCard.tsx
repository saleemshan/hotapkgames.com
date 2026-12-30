import Link from "next/link";
import Image from "next/image";
import { RatingStars } from "./RatingStars";
import { VersionBadge } from "./VersionBadge";
import { DownloadCardButton } from "./DownloadCardButton";
import type { Game } from "@/lib/games";

interface GameCardProps {
  game: Game;
  compact?: boolean;
}

/**
 * Cards repeat up to ~25 times per page and are sent as HTML and RSC payload,
 * so styles live in `.game-card*` (globals.css) instead of long utility strings.
 */
function CardSummary({ game, alt }: { game: Game; alt: string }) {
  return (
    <>
      {game.iconUrl ? (
        // Fixed size (not `fill`) keeps srcset to 1x/2x instead of every width.
        <Image src={game.iconUrl} alt={alt} width={64} height={64} />
      ) : (
        <span className="game-card-initial gradient-primary">
          {game.title.charAt(0)}
        </span>
      )}
      <div>
        <div className="game-card-head">
          <h3>{game.title}</h3>
          <VersionBadge
            isNew={game.isNew}
            isUpdated={game.isUpdated}
            isFeatured={game.isFeatured}
          />
        </div>
        <p>{`${game.version} • ${game.fileSize}`}</p>
        <RatingStars rating={Number(game.rating) || 0} size="sm" />
      </div>
    </>
  );
}

export function GameCard({ game, compact = false }: GameCardProps) {
  const href = `/${game.slug}`;

  if (compact) {
    return (
      <Link href={href} className="game-card game-card-compact game-card-main">
        <CardSummary game={game} alt={`${game.title} APK download icon`} />
      </Link>
    );
  }

  return (
    <div className="game-card">
      <Link href={href} className="game-card-main">
        <CardSummary
          game={game}
          alt={`Download ${game.title} APK for Pakistan – free earning game`}
        />
      </Link>
      {game.description && (
        <p className="game-card-desc">{game.description}</p>
      )}
      <div className="game-card-actions">
        {game.downloadUrl ? (
          <DownloadCardButton url={game.downloadUrl} gameName={game.title} />
        ) : (
          <Link href={href} className="game-card-cta gradient-primary">
            Get APK
          </Link>
        )}
        <Link href={href} className="game-card-details">
          Details
        </Link>
      </div>
    </div>
  );
}
