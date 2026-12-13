import type { Metadata } from "next";
import { ForbiddenView } from "../forbidden";

export const metadata: Metadata = { title: "Admins only", robots: { index: false } };

/** Rendered by proxy.ts (rewrite with status 403) when a non-admin requests /admin. */
export default function ForbiddenPage() {
  return <ForbiddenView />;
}
