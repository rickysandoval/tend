# Slide-up sheet ideal pattern

**Reference implementation:** `EditActivitySheet` (activity/thread "Settings & Actions").

This doc spells out the specific traits of that sheet we want to generalize when implementing or refactoring other similar sheets. Use it as a checklist so each sheet aligns to one coherent experience.

---

## 1. Chrome (wrapper)

- **Use the shared `BottomSheet` component** for every slide-up modal.
- **Title:** In most cases **omit**. Context (what the user opened) and the content of the sheet are enough; a title rarely adds value. Use a title only when needed for disambiguation (e.g. custom ReactNode for entity name). When used: string or ReactNode, section-header typography.
- **Close:** No X button. The user dismisses the sheet by tapping above it (backdrop). **Backdrop tap:** save any in-progress edit (commit then close), *unless* the sheet uses Save/Cancel (§6) — in that case backdrop tap **cancels** (dismiss without saving).
- **Animation:** Slide up (no fade). Handled by BottomSheet.
- **Keyboard:** Sheet is wrapped in KeyboardAvoidingView so form content isn’t hidden when keyboard opens.
- **Scroll:** **Must** be handled by the sheet’s children. BottomSheet does not provide scroll. Each sheet wraps its content in a ScrollView with an appropriate max height when content may overflow. This keeps layout control in the sheet implementation.

**Do not:** Use raw `Modal` + custom overlay/layout for new sheets. Migrate any remaining custom sheets to BottomSheet.

---

## 2. Content order (top to bottom)

1. **Properties / settings** — editable fields (see §3).
2. **Optional loading/error** — inline “Saving…” or error message for property mutations.
3. **Action section** — section label + list of action buttons (see §4).
4. **Danger zone** — divider + destructive action(s) (see §5).

Keep this order consistent so users know where to find “edit this” vs “do this” vs “remove this.”

---

## 3. Property / field pattern (tap-to-edit, optimistic)

For entity **properties** (name, life area, rhythm, etc.) we want **no Save/Cancel** for those fields. User taps to change, change is applied immediately (optimistic where applicable).

- **Label:** `Typography.overline`, `color: Colors.light.textSecondary`, `marginBottom: Spacing.sm`.
- **Value display:** Show current value as tappable text (`Typography.body`, `color: Colors.light.text`). Placeholder when empty: same style with `color: Colors.light.textMuted`, `fontStyle: "italic"`.
- **Tap behavior:** Tap value → expand to editor (text input, chip picker, preset list, etc.). Choosing a new value or blur/submit → **mutate immediately** (e.g. `updateActivity.mutate(...)`). Collapse editor after save.
- **Tap outside the edit area:** When any property editor is expanded (text input, chip picker, preset list, etc.), tapping **anywhere outside that editor** must commit (if the field has a draft, e.g. name) and collapse the editor. “Outside” means: elsewhere in the sheet (e.g. another field’s label, another field’s value, or empty space) or the backdrop. So tapping the “Name” label while the life area picker is open should collapse the picker; tapping the “Reconnect rhythm” value while the name input is open should save the name and collapse it. **Backdrop tap** is the same rule: commit any in-progress value, then close the sheet (see §1 Close). Text inputs get this for free via `onBlur` when focus moves; pickers need an explicit tap-outside handler (e.g. a wrapper that collapses when the user taps outside the picker UI).
- **Text input when expanded:** Bordered input (`borderRadius: Spacing.sm`, `borderColor: Colors.light.border`). Save on `onBlur` and/or `onSubmitEditing`; no separate Save button for that field.
- **Pickers (e.g. life area, interval):** Show options as chips or list; selection triggers immediate mutation and collapses picker.

**Generalize:** Any sheet that edits entity “settings” (name, category, interval, color, etc.) should use this pattern unless the edit is a heavy multi-field form (see §6).

**Tokens:** `field`, `fieldLabel`, `fieldValue`, `fieldPlaceholder`, `inputRow`, `textInput` from EditActivitySheet (or shared from a future design module).

---

## 4. Action buttons (list of things you can do)

For actions that are **not** “edit a property” (e.g. “Mark as complete”, “Move to shelf”, “Archive”) use a consistent **card-style** row, not a plain text list.

- **Section label:** Above the list. `Typography.overline`, `color: Colors.light.textSecondary`, `marginBottom: Spacing.md`. Example: “Move this thread”.
- **Each action row:**
  - Container: `flexDirection: "row"`, `alignItems: "center"`, `paddingVertical: Spacing.md`, `paddingHorizontal: Spacing.md`, `borderRadius: Spacing.cardRadius`, `backgroundColor: Colors.light.surfaceRaised`, `marginBottom: Spacing.sm`.
  - Pressed: `opacity: 0.7`.
  - Icon: FontAwesome, size 16, **semantic color** (e.g. success green, tint, textMuted) — not neutral gray for all.
  - Label: `Typography.caption`, **same color as icon**, `numberOfLines={2}` for long copy. Calm, reassuring copy (e.g. “Archive — you can always bring it back”).
- **Section container:** `marginTop: Spacing.lg`, `paddingTop: Spacing.lg`, `borderTopWidth: 1`, `borderTopColor: Colors.light.borderLight`.

**Generalize:** Any sheet that shows a list of actions (objective: Edit / Archive / Delete; activity: transitions; etc.) should use this **same** action-row style so “list of actions” looks and feels the same everywhere.

**Tokens:** `transitionsSection`, `transitionsLabel`, `transitionButton`, `transitionButtonPressed`, `transitionIcon`, `transitionLabel` (or shared equivalents).

---

## 5. Danger zone

- **Separate block** below the main action list. **Do not** mix destructive action with non-destructive actions in the same list.
- **Container:** `marginTop: Spacing.lg`, `paddingTop: Spacing.lg`, `borderTopWidth: 1`, `borderTopColor: Colors.light.borderLight`.
- **Destructive action:** Row with icon (e.g. trash) + text. Icon and text: `Colors.light.danger`. No filled background; minimal styling so it’s clearly secondary to the main actions.
- **Confirmation:** Tapping destructive action opens a **separate** confirmation modal (centered, overlay) with clear copy (“Remove this thread?”), explanation, and “Yes, remove it” / “Keep it”. Do not perform destructive action without confirmation.

**Generalize:** Any sheet that can delete/remove the entity should have a danger zone at the bottom and use a confirmation modal for the actual delete.

---

## 6. When to use Save/Cancel (exception)

Use a **fixed actions row** as the last child of the sheet (wrap **Cancel** and **Save** in `SheetActionsRow`) only when:

- The sheet is primarily a **multi-field form** where several values are edited together and committing “all or nothing” is the right model (e.g. Edit Touchpoint: date + time + note), or
- The edit is complex enough that tap-to-edit-per-field is awkward (e.g. long note, multiple interdependent fields).

In those cases:

- **Backdrop tap:** Cancels (dismiss without saving). User must use Cancel or Save explicitly.
- **Cancel:** Text-style button (no fill), dismisses without saving.
- **Save:** Primary button (filled, accent color), submits and closes.
- Optional **Remove** (destructive) can live in the same actions row or in a small danger block above it, with confirmation.

**Do not** use Save/Cancel for simple property edits (name, single picker) when tap-to-edit + optimistic is feasible.

---

## 7. Checklist for implementing or aligning a sheet

When building a new sheet or refactoring an existing one to match the ideal:

- [ ] Uses `BottomSheet` (no raw Modal for the sheet chrome).
- [ ] No X button; backdrop tap saves then closes (or cancels if sheet uses Save/Cancel, §6).
- [ ] Scroll: sheet's children include a ScrollView (with max height) when content can overflow; do not rely on BottomSheet for scroll (it has no scroll API).
- [ ] Content order: properties → (loading/error) → action section → danger zone (if applicable).
- [ ] Properties use tap-to-edit + immediate mutation (no Save/Cancel) unless it’s a heavy multi-field form (§6).
- [ ] Property labels: overline, textSecondary; values: body, tappable.
- [ ] Action list uses card-style rows: surfaceRaised, icon + label, semantic colors, same spacing/border as EditActivitySheet.
- [ ] Danger zone separated; destructive action has confirmation modal.
- [ ] If Save/Cancel is used, only for true multi-field form; include a `SheetActionsRow` as the last child with Cancel/Save (and optional Remove).

---

## 8. Current sheets — what to generalize

| Sheet | Uses BottomSheet | Align to ideal |
|-------|------------------|----------------|
| **EditActivitySheet** | Yes | **Reference.** Scroll handled by sheet's own ScrollView (max height). |
| **ObjectiveActionSheet** | Yes | **Action style:** Use same card-style action rows (surfaceRaised, icon + semantic color) as Activity transition buttons. Consider merging with inline label edit (one sheet, Activity-style) in a later pass. |
| **EditObjectiveSheet** | Yes | **Flow:** If we move to single-sheet objective (label tap-to-edit + actions), remove this or use only for “add objective”. **If kept:** Keep as form with fixed Cancel/Save; field styling can match property pattern (label + input). |
| **EditTouchpointSheet** | Yes | **Exception:** Keep Save/Cancel (multi-field: date, time, note). Optional: match property label/input styles; consider “Remove from timeline” in danger zone + confirmation. |
| **LifeAreaSettingsSheet** | Yes | **Property pattern:** Consider evolving to tap-to-edit + optimistic for name and color (no Save/Cancel) to match Activity. Or keep form with fixed actions; ensure field/label styles match. |
| **ChartFilterSheet** | Yes | Filter toggles; no properties/actions in the same sense. Match chrome and typography only. |

---

## 9. Shared tokens / components

- **SheetActionsRow** — For the fixed Cancel/Save (and optional Remove) row at the bottom of a sheet. Use as the last child of BottomSheet. Already implemented; import from `@/components/SheetActionsRow`.

Future (out of scope for this doc but useful later):

- Shared styles or a small “SheetField” component for label + value (tap-to-edit) + expanded input/picker.
- Shared “SheetActionRow” for the card-style action button (icon + label, semantic color).
- Shared “DangerZone” + “ConfirmDestroyModal” for destructive action + confirmation dialog.

Until then, copy the relevant style blocks from `EditActivitySheet.tsx` (field, transitionButton, dangerZone, deleteButton, confirmOverlay, etc.) when implementing a new sheet.
