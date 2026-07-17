# Responsive UI And Accessibility

## Responsive Behavior

Desktop uses a 360px sticky composer and a flexible study workspace. At 800px and below, the layout becomes a single column.

- With no result, the input remains first.
- With generated or restored material, the workspace moves first so mobile users can resume studying immediately.
- The editor and saved library remain below the result.
- Quiz options change from two columns to one before text becomes cramped.
- Fixed-format controls use stable heights, grid tracks, and minimum dimensions.
- The supported minimum viewport is 320px.

This is a responsive web application. It can be deployed once and opened on iOS or Android browsers; a separate native build is not required by the assignment.

## Theme And Motion

The theme toggle persists `light` or `dark` locally and uses the system preference when no selection exists. CSS variables keep semantic colors consistent. Success, error, information, and explanation states use distinct green, red, blue, and gold accents.

Animations are limited to flashcard flipping, short panel entry, and loading feedback. `prefers-reduced-motion` reduces all animation and transition durations.

## Keyboard And Screen Readers

- Native buttons, textareas, radio inputs, fieldsets, legends, and progress elements are retained.
- Tabs implement roving `tabIndex` plus Left, Right, Home, and End keys.
- Flashcards support keyboard flip and arrow navigation.
- Icon-only buttons have accessible names and tooltips.
- Loading uses `aria-busy`; progress and card position use live status text.
- Quiz results receive focus after submission.
- Focus rings remain visible in both themes.
- Tab panels use the expected tab and tabpanel relationships.

## Visual Decisions

The UI is a quiet work surface rather than a marketing page. Repeated study items are cards, while the page structure and current study-set header remain unframed. The green flashcard creates a strong domain-specific focal point; gold is reserved for explanations.

## Tests And Verification

- Theme storage precedence and persistence.
- Tab keyboard navigation and focus.
- Flashcard keyboard navigation.
- Playwright screenshots at 1440px and 390px widths.
- Light and dark theme screenshots.
- Browser-measured document width equals viewport width.

## Interview Questions

**Why reorder content only on mobile when a result exists?** Returning users want the saved study material, while new users still need the input as their first action.

**Why not a component library?** The interface needs a small set of controls, and custom semantic CSS avoids a large dependency while remaining explainable.
