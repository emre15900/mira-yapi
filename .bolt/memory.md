# Project memory

## Product intent & audience

- Landing page for a construction/contracting company showcasing project transformations (şantiye hâli → teslim edilmiş yapı).
- Primary audience: Turkish-speaking clients evaluating construction quality and trust.
- Sections include: Projelerimiz (Projects), Dönüşümler (Transformations), Yaklaşımımız (Our Approach), and others.

## Brand personality & voice

- Professional, trust-forward, durable positioning (original tagline: "BUILT ON TRUST — BUILT TO LAST" → now Turkish).
- All UI copy and decorative text in natural Turkish; no English decorative labels.
- Tone: elegant but grounded in construction craftsmanship.

## Visual design & UX direction

- Gold tones (altın tonları) as the primary accent for interactive and highlight elements.
- Before/After Image Comparison Slider placed between "Projelerimiz" and "Yaklaşımımız": draggable handle (round gold button), labels ÖNCESİ / SONRASI, supports mouse and touch drag, auto-centering animation on first load.
- Existing site fonts retained; no new web fonts introduced.
- Animations: desktop menu underline slide, subtle logo rotation, slider handle auto-glide on load, active section auto-highlighted in gold.
- Mobile hamburger menu: overlay layer above site content, dark backdrop, auto-close on outside tap or scroll; fixed from previously broken state.
- Responsive layout adjustments for slider and menu at mobile breakpoints.

## Decisions, constraints & rationale

- Keep existing font stack; abandoned adding new fonts to avoid unused CSS variables.
- Slider positioned in a dedicated "Dönüşümler" section rather than embedded inside Projects for visual emphasis.
- Turkish localization applied to all decorative/epigraph text previously in English.
- Backdrop overlay added to mobile menu to guarantee reliable close behavior.

## Open questions & assumptions

- User requested "daha net görseller" (clearer images); current comparison images may be placeholders — higher-quality before/after photos likely needed.
- Assumption: gold accent palette and existing fonts are correct; no explicit brand style guide provided.
- No `.bolt/prompt` file exists yet; global instructions may be added later and should override anything here.