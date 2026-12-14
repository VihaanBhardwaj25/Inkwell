/** Browser event that opens the support assistant from anywhere (help page, footer, menus). */
export const OPEN_SUPPORT_EVENT = "inkwell:open-support";

/** Opens the support assistant, optionally asking a question straight away. Client-side only. */
export function openSupport(question?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SUPPORT_EVENT, { detail: { question } }));
}
