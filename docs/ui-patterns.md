# UI Patterns

Ground truth for visual consistency. When building or reviewing a screen, match these patterns. References point to source files rather than screenshots.

---

## Screen shell

Every tab screen follows this structure:

```tsx
<View style={styles.screenContainer}>    // flex:1, bg: Colors.light.background
  <ScrollView
    style={styles.container}
    contentContainerStyle={styles.content}
  >
    ...
  </ScrollView>
  <CreateThreadFAB />                    // if screen supports thread creation
</View>
```

Loading and error early-returns must also use `screenContainer` as the outer wrapper so background color is consistent:

```tsx
if (isLoading) {
  return (
    <View style={styles.screenContainer}>
      <LoadingView message="Loading…" />
    </View>
  );
}
```

Reference: [shelf.tsx](../apps/mobile/app/(tabs)/shelf.tsx), [index.tsx](../apps/mobile/app/(tabs)/index.tsx)

---

## Background colors

| Token | Value | Use |
|---|---|---|
| `Colors.light.background` | `#f8f8f6` (warm gray) | Screen backgrounds — all tab screens |
| `Colors.light.surface` | `#ffffff` | Cards, sheets, modal surfaces |
| `Colors.light.surfaceRaised` | `#f3f4f6` | Elevated surfaces within a card |

**Rule:** Tab screen containers always use `Colors.light.background`, not `surface`.

---

## Screen padding

```ts
content: {
  padding: Spacing.screenPadding,       // 20px on all sides
  paddingBottom: Spacing.screenBottomPadding, // 100px — clears FAB + safe area
}
```

Do not use `Spacing.lg` (16px) or `Spacing.xxl` (24px) for screen-level padding — those are card/section values.

---

## Screen heading block

Every tab screen opens with a title + one-line subtext:

```tsx
<Text style={styles.heading}>Screen Title</Text>
<Text style={styles.subtext}>One calm line describing the screen</Text>
```

```ts
heading: {
  ...Typography.title,               // 24px bold
  color: Colors.light.text,
  marginBottom: Spacing.xs,          // 4px gap between title and subtext
},
subtext: {
  ...Typography.caption,             // 14px — or Typography.body for more weight
  color: Colors.light.textSecondary,
  marginBottom: Spacing.sectionGap,  // 28px before first content
},
```

Reference: [index.tsx:172-174](../apps/mobile/app/(tabs)/index.tsx#L172-L174), [shelf.tsx:104-107](../apps/mobile/app/(tabs)/shelf.tsx#L104-L107)

---

## Typography scale

| Token | Size / Weight | Use |
|---|---|---|
| `Typography.hero` | 32px / 800 | Thread name on detail screen |
| `Typography.title` | 24px / 700 | Screen headings |
| `Typography.sectionHeader` | 18px / 600 | Section headers within a screen |
| `Typography.body` | 16px / 400 | Standard content, form labels |
| `Typography.bodyEmphasis` | 16px / 600 | Thread names in cards, bold inline |
| `Typography.caption` | 14px / 400 | Timestamps, hints, subheadings |
| `Typography.metadata` | 12px / 500 | Badges, state labels |
| `Typography.overline` | 11px / 700 uppercase | "THIS WEEK" section labels |

---

## Spacing scale

| Token | px | Typical use |
|---|---|---|
| `Spacing.xs` | 4 | Tight icon offsets, title↔subtext gap |
| `Spacing.sm` | 8 | Inline element gaps |
| `Spacing.md` | 12 | Standard inner padding, form gaps |
| `Spacing.lg` | 16 | Card padding, element spacing |
| `Spacing.xl` | 20 | Screen horizontal padding (= screenPadding) |
| `Spacing.xxl` | 24 | Section internal spacing |
| `Spacing.xxxl` | 32 | Major zone gaps |
| `Spacing.sectionGap` | 28 | Gap between major sections |
| `Spacing.cardRadius` | 14 | Card border radius |
| `Spacing.badgeRadius` | 12 | Badge/chip border radius |

---

## Interactive elements

**Tappable rows** (thread cards, list items):

```ts
pressed && { opacity: 0.7 }   // always use opacity, not background change
```

**Chevrons / navigation icons:** `FontAwesome`, size 12–14, `Colors.light.textSecondary` for decorative, `Colors.light.tint` for active/linked.

**Chips (active/inactive toggle):**

```ts
chip: {
  paddingVertical: Spacing.sm,
  paddingHorizontal: Spacing.md,
  borderRadius: 8,                    // chips use 8, cards use Spacing.cardRadius (14)
  backgroundColor: Colors.light.background,
  borderWidth: 1,
  borderColor: Colors.light.border,
},
chipActive: {
  backgroundColor: Colors.light.tint,
  borderColor: Colors.light.tint,
},
chipText: { ...Typography.body, color: Colors.light.textSecondary },
chipTextActive: { color: Colors.light.surface, fontWeight: "600" },
```

---

## State views

Use `LoadingView`, `ErrorView`, `EmptyView` from [StateViews.tsx](../apps/mobile/components/StateViews.tsx) — do not build inline replacements.

`EmptyView` renders a bordered card (`Colors.light.surface`, `borderColor: Colors.light.border`, radius 12).

---

## Hardcoded values to avoid

Never hardcode these — use the token:

| Hardcoded | Use instead |
|---|---|
| `"#fff"` | `Colors.light.surface` |
| `padding: 16` at screen level | `Spacing.screenPadding` |
| `paddingBottom: 24` at screen level | `Spacing.screenBottomPadding` |
| `borderRadius: 12` on cards | `Spacing.cardRadius` |
| `fontSize`, `fontWeight` inline | `Typography.*` spread |
