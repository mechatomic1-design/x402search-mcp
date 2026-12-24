export const CATEGORY_SLUGS: Record<string, string>;
export const CATEGORY_ORDER: string[];
export function canonCategory(c: string | null | undefined): string;
export function slugify(s: string): string;
export function buildSlugs(endpoints: any[]): { byId: Map<string, string>; bySlug: Map<string, any> };
