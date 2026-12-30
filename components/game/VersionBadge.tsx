interface VersionBadgeProps {
  isNew?: boolean | null;
  isUpdated?: boolean | null;
  isFeatured?: boolean | null;
}

export function VersionBadge({ isNew, isUpdated, isFeatured }: VersionBadgeProps) {
  if (isNew) return <span className="version-badge is-new">New</span>;
  if (isUpdated) return <span className="version-badge is-updated">Updated</span>;
  if (isFeatured) return <span className="version-badge is-hot">Hot</span>;
  return null;
}
