# Decathlon Smart Description — project rules

Nuit de l'Info 2026, Decathlon Digital challenge "Description Produit Caméléon".
A product page whose layout, content and features adapt to the product
(everyday socks vs technical gravel bike), the user's level and accessibility needs.

## Non-negotiable: data integrity

- Never invent product specs, prices, ratings, reviews, availability, compatibility or technical info.
- Every displayed product value is a `Fact` with a source of one of these kinds:
  `dataset` (JSON path) · `computed` (formula + input facts) · `external` (official Decathlon URL + retrieval date)
  · `unavailable` (explicit reason) · `editorial` (general explanation, never product-specific).
- `src/data/raw/` is the untouched official dataset (see SOURCE.md); its checksums are tested. Never edit it.
- Enrichment lives in `src/data/enrichment/`, from verified official Decathlon sources only.
- Prices and stock are a snapshot (2026-11-16), never presented as live.
- Product information is never hardcoded in components: it flows from data → services → components.
- AI text is rewritten only from the fact sheet, must cite fact ids, and passes the validator; otherwise use the fallback.

## Stack

Vite 8 · React 19 · TypeScript 6 (strict) · Zod · CSS custom properties (tokens in `src/assets/styles/tokens.css`)
· Vitest + Testing Library + axe-core · ESLint (typescript-eslint strict, jsx-a11y strict) · Prettier · Vercel.
No UI kit, state library, router or CSS framework unless explicitly approved.

## Structure

- `src/data/` raw (official) · enrichment (verified external) · generated (reviewed AI texts)
- `src/types/` Zod schemas (used fields only) and domain types
- `src/services/` normalizers, text parsers, business rules, AI client
- `src/components/` UI primitives and product-specific sections
- `src/pages/` page-level components
- `src/hooks/` reusable hooks
- `src/assets/` styles and static assets

## Conventions

- UI language: French. Code, comments and commits: English.
- Accessibility is built in: semantic HTML, keyboard access, visible focus, AA contrast, rem units, reduced motion.
- Tests: unit-test every parser and business rule; axe check for rendered pages.

## Commands

`npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run format`

## Workflow

- Work phase by phase; do not start the next phase without approval.
- Short feature branches. Never commit, merge or push without explicit approval.
- Never delete or overwrite files without explaining why first.
