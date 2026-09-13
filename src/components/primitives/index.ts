/**
 * Product-level component primitives.
 *
 * Rules:
 * - Features import from `@/components/primitives`, never raw `ui/*`
 *   for Button / Dialog / stat-cards / status badges / empty states.
 * - `ui/` stays the raw shadcn layer. `primitives/` is the LegalFlow API.
 * - Square-corner system: no `rounded-*` utilities in primitives
 *   (the global base layer neutralizes them; marketing pages under
 *   `.landing-scope` are the only rounded surface).
 */
export { StatCard } from "./StatCard";
export type { StatTone } from "./StatCard";
export { SectionCard } from "./SectionCard";
export { StatusBadge } from "./StatusBadge";
export { AppDialog } from "./AppDialog";
export { AppButton } from "./AppButton";
export { default as EmptyState } from "../EmptyState";
