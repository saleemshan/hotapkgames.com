"use client";

import { track } from "@vercel/analytics";

import { sendSupabaseEvent } from "@/lib/analytics/track-supabase";

interface DownloadCardButtonProps {
  url: string;
  gameName: string;
}

export function DownloadCardButton({ url, gameName }: DownloadCardButtonProps) {
  return (
    <a
      href={url}
      target="_blank"
      rel="nofollow noopener noreferrer"
      onClick={() => {
        track("download_click", { game: gameName, url });
        sendSupabaseEvent("download_click", { game: gameName, url });
      }}
      className="game-card-cta gradient-primary"
    >
      Download APK
    </a>
  );
}
