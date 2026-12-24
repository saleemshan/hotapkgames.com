import { Download, HardDrive, Smartphone } from "lucide-react";

export interface GameApkSnapshotProps {
  name: string;
  version: string | null;
  size: string | null;
  platform: string | null;
  downloadUrl: string;
}

/**
 * Server-rendered APK facts + crawlable download URL.
 * Keeps version/size/name in HTML even when the engagement popup never opens.
 */
export function GameApkSnapshot({
  name,
  version,
  size,
  platform,
  downloadUrl,
}: GameApkSnapshotProps) {
  const facts = [version?.trim(), size?.trim()].filter(Boolean).join(", ");

  return (
    <section
      id="apk-details"
      aria-labelledby="apk-details-heading"
      className="mt-4 scroll-mt-28 rounded-2xl border border-border bg-card p-4 sm:p-5"
    >
      <h2
        id="apk-details-heading"
        className="font-heading text-lg font-semibold text-foreground"
      >
        {`${name} APK details`}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {`${name} Android APK${facts ? ` (${facts})` : ""}. Check the file on the publisher page after download. HotAPK Games does not host the installer.`}
      </p>

      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2">
          <dt className="text-muted-foreground">Name</dt>
          <dd className="font-medium text-foreground">{name}</dd>
        </div>
        {version ? (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2">
            <dt className="text-muted-foreground">Version</dt>
            <dd className="font-mono text-foreground">{version}</dd>
          </div>
        ) : null}
        {size ? (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2">
            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
              <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              Size
            </dt>
            <dd className="font-medium text-foreground">{size}</dd>
          </div>
        ) : null}
        {platform ? (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2">
            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              Platform
            </dt>
            <dd className="font-medium text-foreground">{platform}</dd>
          </div>
        ) : null}
      </dl>

      <a
        href={downloadUrl}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl gradient-primary px-4 text-base font-heading font-bold text-white sm:w-auto"
      >
        <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
        {`Download ${name} APK`}
      </a>
    </section>
  );
}
