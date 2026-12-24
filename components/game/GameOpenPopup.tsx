"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { HardDrive, Smartphone } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DownloadButton } from "@/components/game/DownloadButton";

export interface GameOpenPopupProps {
  slug: string;
  name: string;
  version: string | null;
  size: string | null;
  platform: string | null;
  iconUrl: string | null;
  downloadUrl: string;
}

const DISMISS_PREFIX = "hotapk-apk-popup:";
const SCROLL_OPEN_PX = 140;

function dismissKey(slug: string) {
  return `${DISMISS_PREFIX}${slug}`;
}

export function GameOpenPopup({
  slug,
  name,
  version,
  size,
  platform,
  iconUrl,
  downloadUrl,
}: GameOpenPopupProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(dismissKey(slug)) === "1") return;
    } catch {
      // Private mode can block storage; still allow the popup.
    }

    let opened = false;
    const show = () => {
      if (opened) return;
      opened = true;
      setOpen(true);
    };

    const onScroll = () => {
      if (window.scrollY >= SCROLL_OPEN_PX) show();
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, [slug]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      try {
        sessionStorage.setItem(dismissKey(slug), "1");
      } catch {
        // Ignore storage failures.
      }
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        overlayClassName="z-[70] bg-black/50 supports-backdrop-filter:backdrop-blur-sm"
        className="z-[70] max-w-[min(100%-1.5rem,22rem)] gap-4 bg-card p-5 sm:max-w-sm"
      >
        <DialogHeader className="items-center text-center sm:text-center">
          {iconUrl ? (
            <div className="relative mx-auto mb-1 h-16 w-16 overflow-hidden rounded-2xl bg-muted">
              <Image
                src={iconUrl}
                alt=""
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
          ) : null}
          <DialogTitle className="font-heading text-xl font-bold">
            Download {name} APK
          </DialogTitle>
          <DialogDescription>
            Same APK details as the page. Sideload only — this site does not host
            the file.
          </DialogDescription>
        </DialogHeader>

        <dl className="grid gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Name</dt>
            <dd className="font-medium text-foreground">{name}</dd>
          </div>
          {version ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Version</dt>
              <dd className="font-mono text-foreground">{version}</dd>
            </div>
          ) : null}
          {size ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                Size
              </dt>
              <dd className="font-medium text-foreground">{size}</dd>
            </div>
          ) : null}
          {platform ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Platform
              </dt>
              <dd className="max-w-[60%] truncate text-right font-medium text-foreground">
                {platform}
              </dd>
            </div>
          ) : null}
        </dl>

        <DownloadButton
          url={downloadUrl}
          gameName={name}
          label={`Download ${name} APK`}
        />
      </DialogContent>
    </Dialog>
  );
}
