# RepoPulse V21 design contract

RepoPulse uses its own monochrome identity, informed by Adobe Spectrum spacing, typography and token guidance, not an Adobe certification or a port of Spectrum components. WCAG 2.2 AA is an accessibility target; automated checks alone do not establish full conformance.

- Native DIP geometry: 1120 × 544 panel, 640 × 104 compact, 95 × 12 hidden trigger (intentional exception, keyboard alternative retained).
- Four discovery cards: 192 DIP rows, 24/16 DIP gaps, 20 DIP internal padding, 28/18/16 DIP typography, 48 DIP NEXT action.
- `src/design-tokens.json` is the geometry and visual token source. Run `npm run design:generate` after editing it; `npm run check` verifies generated CSS consistency. Native smoke verifies actual rendered measurements.
- Preserve reduced motion, keyboard focus, forced colors, stored licenses and user data. No OS DPI multiplier.
- Reference: https://spectrum.adobe.com/page/spacing/ ; https://spectrum.adobe.com/page/design-tokens ; https://www.w3.org/TR/WCAG22/ .
- Release gate: verify, accessibility, catalog, extension and native platform packages. Manual visual inspection, screen reader testing and signed installers remain separate release tasks.
