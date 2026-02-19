/**
 * LifeAreaSettingsSheet — edit life area name and color.
 *
 * Entry: Life Area Detail screen (Settings/Edit). Contains:
 *   - Editable name
 *   - Color: palette strip (10 colors; greyed if used by another area), hex input, simple hue+lightness picker
 *   - Warnings: too-light contrast; "also set to this color" when palette shared
 *   - Save / Cancel
 */

import { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  ScrollView,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { LifeAreaColors } from "@/constants/Colors";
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
  const [draftName, setDraftName] = useState(lifeArea.name);
  const [draftColor, setDraftColor] = useState(lifeArea.color ?? LifeAreaColors[0].name);
  const [hexInputValue, setHexInputValue] = useState("");
  const [showColorEditor, setShowColorEditor] = useState(false);

  const displayHex = draftColorToHex(draftColor);
  const hsl = hexToHsl(displayHex);
  const hueIndex = hsl ? Math.min(Math.floor((hsl.h / 360) * HUE_STEPS), HUE_STEPS - 1) : 0;
  const lightnessIndex = hsl ? Math.min(Math.round(hsl.l * (LIGHTNESS_STEPS - 1)), LIGHTNESS_STEPS - 1) : 2;

  // Sync from lifeArea when sheet opens; collapse color editor when closing
  useEffect(() => {
    if (visible) {
      setDraftName(lifeArea.name);
      const color = lifeArea.color ?? LifeAreaColors[0].name;
      setDraftColor(color);
      setHexInputValue(draftColorToHex(color));
    } else {
      setShowColorEditor(false);
    }
  }, [visible, lifeArea.id, lifeArea.name, lifeArea.color]);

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

  const handleSave = useCallback(() => {
    const name = draftName.trim();
    if (!name) return;
    if (!draftColor) return;
    onSave(name, draftColor);
  }, [draftName, draftColor, onSave]);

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

  const content = (
    <View style={[styles.sheet, Platform.OS === "web" && styles.sheetWeb]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Edit life area</Text>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <FontAwesome name="times" size={18} color={Colors.light.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Name */}
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          value={draftName}
          onChangeText={setDraftName}
          placeholder="Life area name"
          placeholderTextColor={Colors.light.textMuted}
          autoCapitalize="words"
        />

        {/* Color: current swatch + label, expand to full editor via Change */}
        <Text style={[styles.label, styles.labelTop]}>Color</Text>
        <View style={styles.colorPreviewRow}>
          <View style={[styles.colorSwatch, { backgroundColor: displayHex }]} />
          <Text style={styles.colorSummary}>
            {LifeAreaColors.some((c) => c.name === draftColor) ? draftColor : displayHex}
          </Text>
          <Pressable
            onPress={() => setShowColorEditor((v) => !v)}
            hitSlop={8}
            style={styles.changeColorButton}
          >
            <Text style={styles.changeColorButtonText}>
              {showColorEditor ? "Hide" : "Change"}
            </Text>
          </Pressable>
        </View>

        {showColorEditor ? (
          <>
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
        ) : null}
      </ScrollView>

      {/* Save / Cancel — fixed at bottom so always visible */}
      <View style={styles.actions}>
        <Pressable style={styles.cancelBtn} onPress={onClose}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
        <Pressable
          style={[styles.saveBtn, (!draftName.trim() || isSaving) && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={!draftName.trim() || isSaving}
        >
          <Text style={styles.saveBtnText}>{isSaving ? "Saving…" : "Save"}</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardAvoid}
        >
          {content}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  keyboardAvoid: {
    maxHeight: "85%",
    alignSelf: "stretch",
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Spacing.lg,
    borderTopRightRadius: Spacing.lg,
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
    maxHeight: "85%",
  },
  sheetWeb: {
    maxHeight: "75%",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  scroll: {
    maxHeight: 320,
  },
  scrollContent: {
    paddingBottom: Spacing.md,
    flexGrow: 0,
  },
  label: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.xs,
  },
  labelTop: {
    marginTop: Spacing.md,
  },
  input: {
    ...Typography.body,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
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
  changeColorButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  changeColorButtonText: {
    ...Typography.body,
    color: Colors.light.tint,
    fontWeight: "600",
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
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    minWidth: 100,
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
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: Spacing.sm,
    paddingTop: Spacing.lg,
    marginTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.border,
    flexShrink: 0,
  },
  cancelBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  cancelBtnText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  saveBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.badgeRadius,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    ...Typography.body,
    fontWeight: "600",
    color: "#ffffff",
  },
});
