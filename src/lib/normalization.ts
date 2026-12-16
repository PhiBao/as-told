export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug || "recipe";
}

/** Trim, collapse whitespace, lowercase, strip trailing ?!. — used for exact-gap matching. */
export function normalizeQuestion(question: string): string {
  return question
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/[?!.]+$/, "")
    .trim();
}
