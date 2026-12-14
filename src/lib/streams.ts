/** College streams a class list can be built for (class_lists.stream). */
export const STREAMS = [
  { value: "science", label: "Science (Engineering)", short: "Science" },
  { value: "commerce", label: "Commerce", short: "Commerce" },
  { value: "arts", label: "Arts", short: "Arts" },
] as const;

export type Stream = (typeof STREAMS)[number]["value"];

export const isStream = (v: unknown): v is Stream => STREAMS.some((s) => s.value === v);
