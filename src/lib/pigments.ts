/**
 * Each aisle owns a pigment (see DESIGN.md): writing = royal ink, paper = saffron,
 * art = rose, school = leaf. The CSS classes set --pg, --pg-tint and --pg-deep.
 */
const PIGMENT_CLASS: Record<string, string> = {
  writing: "pigment-writing",
  paper: "pigment-paper",
  art: "pigment-art",
  school: "pigment-school",
};

export function pigmentClass(category: string | null | undefined): string {
  return PIGMENT_CLASS[category ?? ""] ?? "pigment-writing";
}
