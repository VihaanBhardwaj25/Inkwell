import clsx from "clsx";

const TINTS = ["bg-royal-tint text-royal-deep", "bg-rose-tint text-rose-deep", "bg-leaf-tint text-leaf-deep", "bg-saffron-tint text-saffron-deep"];

export function avatarUrl(user: { id: string; avatarVersion: number }) {
  return user.avatarVersion > 0 ? `/api/avatar/${user.id}?v=${user.avatarVersion}` : null;
}

export function initials(name: string) {
  const parts = name.replace(/\(.*?\)/g, "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/** Profile picture, or initials on a pigment tint picked from the user id. */
export function Avatar({ user, size = 32, className }: { user: { id: string; name: string; avatarVersion: number }; size?: number; className?: string }) {
  const url = avatarUrl(user);
  const tint = TINTS[[...user.id].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <span
      className={clsx("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold", !url && tint, className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-hidden
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny, versioned, already-optimised WebP
        <img src={url} alt="" width={size} height={size} className="h-full w-full object-cover" />
      ) : (
        initials(user.name)
      )}
    </span>
  );
}
