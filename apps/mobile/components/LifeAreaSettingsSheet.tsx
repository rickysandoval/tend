/**
 * LifeAreaSettingsSheet — edit life area name and color.
 *
 * Property pattern (§3): tap-to-edit, optimistic updates. No Save/Cancel.
 * Entry: Life Area Detail screen (Settings/Edit). Name and color mutate on blur/select.
 * Future: action section + danger zone can be added below properties.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Dimensions } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { LifeAreaColors } from "@/constants/Colors";
import { BottomSheet } from "@/components/BottomSheet";
import {
  hexToHsl,
  hslToHex,
  isTooLightForContrast,
  isValidHex,
} from "@/lib/color-utils";
import type { LifeArea } from "@/lib/api/types";

const PICKER_SATURATION = 0.75;
const HUE_STEPS = 12;
const LIGHTNESS_STEPS = 6;

interface LifeAreaSettingsSheetProps {
  visible: boolean;
  onClose: () => void;
  lifeArea: LifeArea;
  /** All life areas (to grey out palette entries used by others and show "also used" warning). */
  allLifeAreas: LifeArea[];
  /** Called on each field commit (name blur, color change). Sheet stays open; parent does not close on success. */
  onSave: (name: string, color: string) => void;
  isSaving?: boolean;
}

/** Resolve draft color string to display hex (accent). */
function draftColorToHex(draftColor: string | undefined): string {
  if (draftColor == null || draftColor === "") return LifeAreaColors[0].accent;
  const palette = LifeAreaColors.find((c) => c.name === draftColor);
  if (palette) return palette.accent;
  if (isValidHex(draftColor)) return draftColor.length === 4 ? expandShortHex(draftColor) : draftColor;
  return LifeAreaColors[0].accent;
}

function expandShortHex(short: string): string {
  const s = short.replace(/^#/, "");
  if (s.length !== 3) return short;
  return `#${s[0]}${s[0]}${s[1]}${s[1]}${s[2]}${s[2]}`;
}

export function LifeAreaSettingsSheet({
  visible,
  onClose,
  lifeArea,
  allLifeAreas,
  onSave,
  isSaving = false,
}: LifeAreaSettingsSheetProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(lifeArea.name);
  const [draftColor, setDraftColor] = useState(lifeArea.color ?? LifeAreaColors[0].name);
  const [hexInputValue, setHexInputValue] = useState("");
  const [showColorEditor, setShowColorEditor] = useState(false);
  const nameInputRef = useRef<TextInput>(null);

  const displayHex = draftColorToHex(draftColor);
  const hsl = hexToHsl(displayHex);
  const hueIndex = hsl ? Math.min(Math.floor((hsl.h / 360) * HUE_STEPS), HUE_STEPS - 1) : 0;
  const lightnessIndex = hsl ? Math.min(Math.round(hsl.l * (LIGHTNESS_STEPS - 1)), LIGHTNESS_STEPS - 1) : 2;

  // Sync from lifeArea when sheet opens; collapse editors when closing
  useEffect(() => {
    if (visible) {
      setDraftName(lifeArea.name);
      const color = lifeArea.color ?? LifeAreaColors[0].name;
      setDraftColor(color);
      setHexInputValue(draftColorToHex(color));
    } else {
      setEditingName(false);
      setShowColorEditor(false);
    }
  }, [visible, lifeArea.id, lifeArea.name, lifeArea.color]);

  const commitName = useCallback(() => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== lifeArea.name) {
      onSave(trimmed, draftColor);
    } else if (!trimmed) {
      setDraftName(lifeArea.name);
    }
    setEditingName(false);
  }, [draftName, draftColor, lifeArea.name, onSave]);

  /** Save current draft color and close color editor. (Color is not saved optimistically; only Save or backdrop close.) */
  const handleSaveColor = useCallback(() => {
    const name = draftName.trim() || lifeArea.name;
    const color = lifeArea.color ?? LifeAreaColors[0].name;
    if (draftColor && draftColor !== color) {
      onSave(name, draftColor);
    }
    setShowColorEditor(false);
  }, [draftName, draftColor, lifeArea.name, lifeArea.color, onSave]);

  /** Revert color to last saved and close color editor. */
  const handleCancelColor = useCallback(() => {
    const saved = lifeArea.color ?? LifeAreaColors[0].name;
    setDraftColor(saved);
    setHexInputValue(draftColorToHex(saved));
    setShowColorEditor(false);
  }, [lifeArea.color]);

  const handleHexBlur = useCallback(() => {
    const trimmed = hexInputValue.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const withHash = `#${trimmed}`;
      if (isValidHex(withHash)) setDraftColor(withHash.length === 4 ? expandShortHex(withHash) : withHash);
    } else if (isValidHex(trimmed)) {
      setDraftColor(trimmed.length === 4 ? expandShortHex(trimmed) : trimmed);
    }
  }, [hexInputValue]);

  const handleHexChange = useCallback((text: string) => {
    setHexInputValue(text);
    const trimmed = text.trim();
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    if (isValidHex(withHash)) setDraftColor(withHash.length === 4 ? expandShortHex(withHash) : withHash);
  }, []);

  const handlePaletteSelect = useCallback((paletteName: string) => {
    setDraftColor(paletteName);
    setHexInputValue(LifeAreaColors.find((c) => c.name === paletteName)?.accent ?? draftColorToHex(paletteName));
  }, []);

  const handleHueSelect = useCallback((index: number) => {
    const h = (index / HUE_STEPS) * 360;
    const l = hsl ? hsl.l : 0.5;
    const hex = hslToHex(h, PICKER_SATURATION, l);
    setDraftColor(hex);
    setHexInputValue(hex);
  }, [hsl]);

  const handleLightnessSelect = useCallback((index: number) => {
    const l = index / (LIGHTNESS_STEPS - 1);
    const h = hsl ? hsl.h : 0;
    const hex = hslToHex(h, PICKER_SATURATION, l);
    setDraftColor(hex);
    setHexInputValue(hex);
  }, [hsl]);

  /** Collapse all editors. Name: commit if dirty. Color: revert (cancel) and close. */
  const handleCollapseAllEditors = useCallback(() => {
    commitName();
    if (showColorEditor) {
      const saved = lifeArea.color ?? LifeAreaColors[0].name;
      setDraftColor(saved);
      setHexInputValue(draftColorToHex(saved));
    }
    setShowColorEditor(false);
  }, [commitName, showColorEditor, lifeArea.color]);

  const handleStartEditName = useCallback(() => {
    handleCollapseAllEditors();
    setDraftName(lifeArea.name);
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.focus(), 100);
  }, [lifeArea.name, handleCollapseAllEditors]);

  /** Backdrop tap: commit any in-progress edit then close (§1). */
  const handleClose = useCallback(() => {
    const name = draftName.trim();
    if (name && (name !== lifeArea.name || draftColor !== (lifeArea.color ?? LifeAreaColors[0].name))) {
      onSave(name, draftColor);
    }
    onClose();
  }, [draftName, draftColor, lifeArea.name, lifeArea.color, onSave, onClose]);

  // Palette names used by other life areas (different id)
  const paletteUsedByOther = useCallback(
    (paletteName: string) => {
      return allLifeAreas.find((la) => la.id !== lifeArea.id && la.color === paletteName);
    },
    [allLifeAreas, lifeArea.id]
  );

  const otherAreaWithSameColor = draftColor && LifeAreaColors.some((c) => c.name === draftColor)
    ? paletteUsedByOther(draftColor)
    : null;

  const contrastWarning = isTooLightForContrast(displayHex);

  const scrollMaxHeight = Dimensions.get("window").height * 0.7;

  return (
    <BottomSheet visible={visible} onClose={handleClose}>
      <ScrollView
        style={[styles.sheetScroll, { maxHeight: scrollMaxHeight }]}
        contentContainerStyle={styles.sheetScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={handleCollapseAllEditors} style={styles.tapOutsideTarget}>
          {/* Name — tap-to-edit */}
          <View style={styles.field}>
            <Text style={styles.label}>Name</Text>
            {editingName ? (
              <TextInput
                ref={nameInputRef}
                style={styles.input}
                value={draftName}
                onChangeText={setDraftName}
                onBlur={commitName}
                onSubmitEditing={commitName}
                returnKeyType="done"
                placeholder="Life area name"
                placeholderTextColor={Colors.light.textMuted}
                autoCapitalize="words"
              />
            ) : (
              <Pressable onPress={handleStartEditName}>
                <Text style={[styles.fieldValue, !lifeArea.name && styles.fieldPlaceholder]}>
                  {lifeArea.name || "Add a name"}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Color: tap to expand editor */}
          <View style={styles.field}>
            <Text style={[styles.label, styles.labelTop]}>Color</Text>
            {showColorEditor ? (
              <>
                <View style={styles.colorPreviewRow}>
                  <View style={[styles.colorSwatch, { backgroundColor: displayHex }]} />
                  <Text style={styles.colorSummary}>
                    {LifeAreaColors.some((c) => c.name === draftColor) ? draftColor : displayHex}
                  </Text>
                  <View style={styles.colorEditorActions}>
                    <Pressable onPress={handleCancelColor} hitSlop={8} style={styles.changeColorButton}>
                      <Text style={styles.colorCancelText}>Cancel</Text>
                    </Pressable>
                    <Pressable onPress={handleSaveColor} hitSlop={8} style={styles.changeColorButton}>
                      <Text style={styles.changeColorButtonText}>Save</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.colorEditorRow}>
                  <Text style={styles.hexLabel}>Hex</Text>
                  <TextInput
                    style={styles.hexInput}
                    value={hexInputValue}
                    onChangeText={handleHexChange}
                    onBlur={handleHexBlur}
                    placeholder="#RRGGBB"
                    placeholderTextColor={Colors.light.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <Text style={styles.paletteLabel}>Palette</Text>
                <View style={styles.paletteRow}>
                  {LifeAreaColors.map((c) => {
                    const usedByOther = paletteUsedByOther(c.name);
                    const isSelected = draftColor === c.name;
                    return (
                      <Pressable
                        key={c.name}
                        style={[
                          styles.paletteSwatch,
                          { backgroundColor: c.accent },
                          usedByOther && styles.paletteSwatchGreyed,
                          isSelected && styles.paletteSwatchSelected,
                        ]}
                        onPress={() => handlePaletteSelect(c.name)}
                        accessibilityLabel={`Color ${c.name}`}
                        accessibilityState={{ selected: isSelected }}
                      />
                    );
                  })}
                </View>

                <Text style={styles.pickerLabel}>Picker</Text>
                <View style={styles.hueRow}>
                  {Array.from({ length: HUE_STEPS }, (_, i) => {
                    const h = (i / HUE_STEPS) * 360;
                    const hex = hslToHex(h, 1, 0.5);
                    return (
                      <Pressable
                        key={i}
                        style={[styles.hueSegment, { backgroundColor: hex }, hueIndex === i && styles.hueSegmentSelected]}
                        onPress={() => handleHueSelect(i)}
                      />
                    );
                  })}
                </View>
                <View style={styles.lightnessRow}>
                  {Array.from({ length: LIGHTNESS_STEPS }, (_, i) => {
                    const l = i / (LIGHTNESS_STEPS - 1);
                    const h = hsl?.h ?? 0;
                    const hex = hslToHex(h, PICKER_SATURATION, l);
                    return (
                      <Pressable
                        key={i}
                        style={[
                          styles.lightnessSegment,
                          { backgroundColor: hex },
                          lightnessIndex === i && styles.lightnessSegmentSelected,
                        ]}
                        onPress={() => handleLightnessSelect(i)}
                      />
                    );
                  })}
                </View>

                {contrastWarning ? (
                  <View style={styles.warningBox}>
                    <FontAwesome name="exclamation-triangle" size={14} color={Colors.light.warning} />
                    <Text style={styles.warningText}>This color may be hard to read on light backgrounds.</Text>
                  </View>
                ) : null}
                {otherAreaWithSameColor ? (
                  <View style={styles.warningBox}>
                    <FontAwesome name="info-circle" size={14} color={Colors.light.textSecondary} />
                    <Text style={styles.warningText}>
                      {otherAreaWithSameColor.name} is also set to this color.
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <Pressable
                onPress={() => {
                  handleCollapseAllEditors();
                  setShowColorEditor(true);
                }}
                style={styles.colorPreviewRow}
              >
                <View style={[styles.colorSwatch, { backgroundColor: displayHex }]} />
                <Text style={styles.colorSummary}>
                  {LifeAreaColors.some((c) => c.name === draftColor) ? draftColor : displayHex}
                </Text>
                <Text style={styles.changeColorButtonText}>Change</Text>
              </Pressable>
            )}
          </View>

          {isSaving ? <Text style={styles.savingText}>Saving…</Text> : null}
        </Pressable>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  sheetScrollContent: {
    paddingBottom: Spacing.md,
  },
  tapOutsideTarget: {
    flexGrow: 1,
  },
  field: {
    marginBottom: Spacing.lg,
  },
  fieldValue: {
    ...Typography.body,
    color: Colors.light.text,
    paddingVertical: Spacing.xs,
  },
  fieldPlaceholder: {
    color: Colors.light.textMuted,
    fontStyle: "italic",
  },
  savingText: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
    textAlign: "center",
  },
  label: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  labelTop: {
    marginTop: Spacing.md,
  },
  input: {
    ...Typography.body,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.light.background,
  },
  colorPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  colorSwatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  colorSummary: {
    ...Typography.body,
    color: Colors.light.text,
    flex: 1,
  },
  colorEditorActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  changeColorButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  changeColorButtonText: {
    ...Typography.body,
    color: Colors.light.tint,
    fontWeight: "600",
  },
  colorCancelText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  colorEditorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  hexLabel: {
    ...Typography.metadata,
    color: Colors.light.textSecondary,
  },
  hexInput: {
    ...Typography.body,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minWidth: 100,
    backgroundColor: Colors.light.background,
  },
  paletteLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  paletteRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  paletteSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
  },
  paletteSwatchGreyed: {
    opacity: 0.5,
  },
  paletteSwatchSelected: {
    borderColor: Colors.light.text,
  },
  pickerLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  hueRow: {
    flexDirection: "row",
    gap: 2,
    marginBottom: Spacing.sm,
  },
  hueSegment: {
    flex: 1,
    height: 24,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  hueSegmentSelected: {
    borderColor: Colors.light.text,
    borderWidth: 2,
  },
  lightnessRow: {
    flexDirection: "row",
    gap: 2,
  },
  lightnessSegment: {
    flex: 1,
    height: 28,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  lightnessSegmentSelected: {
    borderColor: Colors.light.text,
    borderWidth: 2,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.light.surfaceRaised,
    borderRadius: Spacing.badgeRadius,
  },
  warningText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    flex: 1,
  },
});
