# Shared BottomSheet Component — Plan

**Current implementation:** BottomSheet has no X button (dismiss via backdrop only), **no scroll API**, and **no actions prop** — each sheet wraps its content in its own `ScrollView` (when needed) and uses `SheetActionsRow` as the last child for Cancel/Save. See `docs/SlideUpSheet-ideal-pattern.md` for the canonical pattern.

---

## Goal

One reusable bottom-sheet component so that:
- Layout and height behavior are consistent (no gap under actions when content is short).
- Overlay, backdrop, header, scroll, and fixed actions are implemented once.
- Existing sheets can migrate incrementally.

---

## Current Usage Summary

| Sheet | Title | Close (X) | Animation | Scroll | Fixed actions | Keyboard | Sheet height |
|-------|--------|-----------|-----------|--------|----------------|----------|--------------|
| LifeAreaSettingsSheet | "Edit life area" | ✓ | slide | ✓ max 320 | Cancel + Save | ✓ | max 85%/75% → **gap** |
| EditActivitySheet | "Settings & Actions" | ✓ | slide | ✓ all content | none | no | max 85% |
| EditObjectiveSheet | "Edit Objective" | ✓ | slide | no | none (in flow) | no | content |
| EditTouchpointSheet | "Edit Touchpoint" | ✓ | slide | no | in flow | no | max 85% |
| ObjectiveActionSheet | objective label only | no | fade | no | list + Cancel | no | content |
| ChartFilterSheet | "Show in chart" | ✓ | slide | ✓ | none | no | max 70%/50% |
| CreateActivitySheet | step title | — | fade + gesture | custom | — | ✓ | custom (wizard) |

CreateActivitySheet is a multi-step wizard with its own animation; we **exclude it** from the first version of BottomSheet and keep it as-is.

---

## 1. Prop analysis: needed vs premature

| Prop | Verdict | Reason |
|------|--------|--------|
| **animationType** | **Drop (align)** | Only ObjectiveActionSheet uses `"fade"`; every other sheet uses `"slide"`. Adding a prop for one consumer is premature. Standardize on `"slide"` and change ObjectiveActionSheet to match. If we later need fade for a specific UX, we can add it. |
| **title** | Keep (unify) | One prop: `title?: string \| ReactNode`. String → section header style + X. ReactNode → render as-is + X. Omit → no header. Replaces separate `header` prop. |
| **header** | **Drop (unify)** | Merge into `title`: when caller needs custom header (e.g. objective label with numberOfLines), pass a node as `title`. Same row + X; only difference is who supplies the content. |
| **showCloseButton** | **Drop** | Always show X when `title` is set (string or node). Revisit later if we ever need a case without X. |
| **scrollable** | **Dropped** | Scroll is the sheet’s responsibility: each sheet wraps its content in a `ScrollView` with an appropriate max height (see SlideUpSheet-ideal-pattern). |
| **scrollMaxHeight** | **Dropped** | Same: no scroll API on BottomSheet. |
| **actions** | Keep | LifeArea has a fixed row; others have buttons in flow. We need the slot. Whether we *align* form sheets to use it is below. |
| **keyboardAvoiding** | **Drop (align)** | Only LifeAreaSettingsSheet uses it today. EditObjectiveSheet and EditTouchpointSheet have text inputs but don’t use KeyboardAvoidingView — inconsistent. Align: always use keyboard avoiding for the sheet (wrap sheet in KeyboardAvoidingView when keyboard opens). Then no prop. |
| **maxHeightPercent** | **Drop (align)** | Used by LifeArea (→ gap), EditTouchpoint, ChartFilter, EditActivity, Archived. The gap comes from combining % cap with fixed actions. Align: sheet is **always content-sized** (no % cap). Long content is wrapped in the sheet's own `ScrollView` with a pixel max height (e.g. `Dimensions.get("window").height * 0.85`). One behavior, no gap, simpler API. |
| **children** | Keep | Body content. Required. |

**Summary:** Drop **animationType**, **showCloseButton**, **keyboardAvoiding**, **maxHeightPercent**, **scrollable**, **scrollMaxHeight**. Scroll is implemented by each sheet (see SlideUpSheet-ideal-pattern).

---

## 2. Alignment: props that exist only because current sheets disagree

These are cases where we can **standardize behavior** instead of encoding the inconsistency in the API.

| Inconsistency | Current state | Recommendation |
|---------------|---------------|-----------------|
| **Animation** | ObjectiveActionSheet = fade; all others = slide | Use **slide** for all. No `animationType` prop. ObjectiveActionSheet migrates to slide. |
| **Close button** | ObjectiveActionSheet has no X; rest have X | **Always show X** when there is a title (string or custom node). Same behavior for all. Revisit later if we need a case without X. |
| **Keyboard avoiding** | Only LifeArea wraps in KeyboardAvoidingView; EditObjective / EditTouchpoint have inputs but don’t | **Always** wrap the sheet in KeyboardAvoidingView (or at least when sheet has focusable content). Improves all form sheets; no prop. |
| **Sheet height** | Mix of content-sized (EditObjective) vs % cap (LifeArea, EditTouchpoint, ChartFilter, EditActivity) | **Always content-sized.** No `maxHeightPercent`. Long content → scroll with a max height (pixel). EditActivitySheet wraps its content in a `ScrollView` with a max height derived from `Dimensions`. |
| **Actions placement** | LifeArea = fixed row; EditObjective / EditTouchpoint = buttons in flow | **Align:** use fixed **actions** row for all form sheets (LifeArea, EditObjective, EditTouchpoint). Same layout, same gap-free behavior. Migrate EditObjective and EditTouchpoint to pass Save/Cancel/Remove into `actions`. |
| **Scroll** | Was: BottomSheet `scrollable` + `scrollMaxHeight` | **Each sheet** wraps its content in `ScrollView` with its own max height (e.g. 50%–85% of window). No scroll props on BottomSheet. |

Result: fewer props, one consistent layout model (content-sized sheet, optional scroll with fixed max height, optional fixed actions row, always keyboard-aware).

---

## Proposed API (revised)

### Component: `BottomSheet`

**Location:** `apps/mobile/components/BottomSheet.tsx` (and optionally `BottomSheet.Actions` or a small actions helper).

**Props:**

```ts
interface BottomSheetProps {
  /** Controlled visibility */
  visible: boolean;
  /** Called when backdrop is pressed or close (X) button is pressed */
  onClose: () => void;

  /**
   * Header content. When set, we show a header row with close (X) button.
   * - string: render with section header typography + X.
   * - ReactNode: render as-is + X (e.g. <Text numberOfLines={1}>{label}</Text>).
   * Omit for no header.
   */
  title?: string | React.ReactNode;

  /** Body content. Sheets that need scroll use a ScrollView with max height; sheets that need Cancel/Save add SheetActionsRow as the last child. */
  children: React.ReactNode;
}
```

**Behavior:**

1. **Modal** — Always `animationType="slide"`. No option (aligned).
2. **Overlay** — Full screen, `flex: 1`, `justifyContent: "flex-end"`. Backdrop + sheet wrapper.
3. **Backdrop** — Absolute fill, dimmed, `onPress={onClose}`. Tapping sheet does not close.
4. **Sheet container** — Always content-sized (no `maxHeight` %). Prevents gap under actions.
5. **Header** — If `title` is set: row with title content (string → styled with `Typography.sectionHeader`; node → rendered as-is) + close (X). Always show X when there is a title. If `title` omitted: no header.
6. **Body** — Render `children` as-is. Sheets that need scroll wrap their content in a `ScrollView` with a max height; sheets that need Cancel/Save add `SheetActionsRow` as the last child (see SlideUpSheet-ideal-pattern).
7. **Keyboard** — Always wrap sheet in `KeyboardAvoidingView` so form sheets shift when keyboard opens (aligned).

**Styling (internal):**

- Reuse `Colors`, `Typography`, `Spacing` from the app.
- Sheet: `backgroundColor: Colors.light.surface`, `borderTopLeftRadius`, `borderTopRightRadius: Spacing.lg`, `padding: Spacing.lg`, `paddingBottom: Spacing.md`.
- Header row: `flexDirection: "row"`, `justifyContent: "space-between"`, `alignItems: "center"`, `marginBottom: Spacing.md`.
- Actions row: `flexDirection: "row"`, `justifyContent: "flex-end"`, `alignItems: "center"`, `gap: Spacing.sm`, `paddingTop: Spacing.lg`, `marginTop: Spacing.md`, `borderTopWidth: StyleSheet.hairlineWidth`, `borderTopColor: Colors.light.border`, `flexShrink: 0`.

---

## Usage Examples (after migration)

**LifeAreaSettingsSheet**

- `visible`, `onClose`, `title="Edit life area"`. Children: `ScrollView` (max height) wrapping name input, color editor, etc.; then `SheetActionsRow` with Cancel/Save.
- Children: name input, color preview, color editor (palette, hex, picker), warnings.
- Sheet is content-sized; keyboard avoiding is always on.

**EditObjectiveSheet** (aligned: fixed actions)

- `visible`, `onClose`, `title="Edit Objective"`.
- Children: label field; then `SheetActionsRow` with Cancel/Save.

**EditTouchpointSheet** (aligned: fixed actions)

- `visible`, `onClose`, `title="Edit Touchpoint"`.
- Children: fields; then `SheetActionsRow` with Cancel/Save and optional Remove.

**ObjectiveActionSheet** (aligned: slide, same X as others)

- `visible`, `onClose`, `title={<Text numberOfLines={1}>{objective.label}</Text>}` (custom title content; X shown like other sheets).
- Children: action rows + Cancel row.

**ChartFilterSheet**

- `visible`, `onClose`, `title="Show in chart"`.
- Children: `ScrollView` (e.g. max height 50% window) wrapping list of toggles. No `actions`.

**EditActivitySheet**

- `visible`, `onClose`, `title="Settings & Actions"`.
- Children: `ScrollView` (e.g. max height 85% window) wrapping settings + transitions + danger zone. No `actions` row.

---

## Migration Order (suggested)

1. Implement `BottomSheet` and use it in **LifeAreaSettingsSheet** only (fix gap, validate API).
2. Migrate **EditObjectiveSheet**, **EditTouchpointSheet**, **ChartFilterSheet**, **ObjectiveActionSheet** one by one.
3. Optionally migrate **EditActivitySheet** (more content, same pattern).

---

## Out of Scope (v1)

- CreateActivitySheet (different UX: steps, gesture, custom animation).
- Theming / dark mode (use current Colors; can add later).
- `BottomSheet.Actions` subcomponent (callers can pass `actions={<View style={row}>...</View>}` or we add a small helper later).

---

## File Changes (summary)

- **New:** `apps/mobile/components/BottomSheet.tsx` — single component, internal styles.
- **Update:** `LifeAreaSettingsSheet.tsx` — use `<BottomSheet ...>` and remove local Modal/overlay/sheet/scroll/actions layout; keep form state and color logic.
- **Later:** Same idea for other sheets listed above.

If this shape works for you, next step is implementing `BottomSheet` and wiring it into `LifeAreaSettingsSheet` only, then iterating on the API if needed.
