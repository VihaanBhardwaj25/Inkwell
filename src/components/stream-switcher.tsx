"use client";

import { useRouter } from "next/navigation";
import type { Stream } from "@/lib/streams";
import { StreamSelect } from "./class-list-browser";

/** On a college kit, switching stream opens that stream's kit. */
export function StreamSwitcher({ current, targets }: { current: Stream; targets: Partial<Record<Stream, string>> }) {
  const router = useRouter();
  return (
    <StreamSelect
      id="kit-stream"
      value={current}
      onChange={(s) => {
        const slug = targets[s];
        router.push(slug ? `/class-lists/${slug}` : `/class-lists?stream=${s}#college`);
      }}
    />
  );
}
