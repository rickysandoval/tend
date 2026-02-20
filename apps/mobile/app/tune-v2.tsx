/**
 * Viz tuning — adjust the thread-activity visualization algorithm.
 *
 * Edits are live-previewed but only applied to real screens on explicit Save.
 */

import { useMemo, useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
} from "react-native";
import { useRouter } from "expo-router";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useActiveThreadsByLifeArea } from "@/hooks/use-life-areas";
import { useRecentTouchpoints } from "@/hooks/use-touchpoints";
import {
  computeThreadCircles,
  DEFAULT_CONFIG,
  type ThreadActivityConfig,
  type ThreadInput,
} from "@/lib/thread-activity-weights";
import {
  ActivityCircleViz,
  type ActivityCircleItem,
} from "@/components/ActivityCircleViz";
import { useActivityConfig } from "@/contexts/activity-config";
import { LoadingView, ErrorView } from "@/components/StateViews";
import type { LifeAreaGroup } from "@/lib/life-areas";

// ---------------------------------------------------------------------------
// Param row — label + number input (same pattern as tune.tsx)
// ---------------------------------------------------------------------------

function ParamRow({
  label,
  value,
  onChange,
  min,
  max,
  step: _step = 0.01,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
  hint?: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText(String(value));
  }, [value]);
  const commit = useCallback(() => {
    const n = parseFloat(text);
    if (!Number.isNaN(n)) {
      const clamped = Math.min(max, Math.max(min, n));
      onChange(clamped);
      setText(String(clamped));
    } else {
      setText(String(value));
    }
  }, [text, min, max, onChange, value]);

  return (
    <View style={paramStyles.row}>
      <View style={paramStyles.labelCol}>
        <Text style={paramStyles.label} numberOfLines={1}>
          {label}
        </Text>
        {hint ? (
          <Text style={paramStyles.hint} numberOfLines={2}>
            {hint}
          </Text>
        ) : null}
      </View>
      <TextInput
        style={paramStyles.input}
        value={text}
        onChangeText={setText}
        onBlur={commit}
        keyboardType="decimal-pad"
        selectTextOnFocus
      />
    </View>
  );
}

const paramStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
  },
  labelCol: {
    flex: 1,
    gap: 2,
  },
  label: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  hint: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.light.textMuted,
  },
  input: {
    ...Typography.body,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.borderLight,
    borderRadius: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    minWidth: 56,
    textAlign: "right",
  },
});

// ---------------------------------------------------------------------------
// Score debug table — shows intermediate values per thread
// ---------------------------------------------------------------------------

function ScoreTable({
  items,
}: {
  items: (ActivityCircleItem & { score: number; blended: number })[];
}) {
  if (items.length === 0) return null;
  return (
    <View style={tableStyles.wrap}>
      <View style={tableStyles.headerRow}>
        <Text style={[tableStyles.cell, tableStyles.nameCell, tableStyles.header]}>Thread</Text>
        <Text style={[tableStyles.cell, tableStyles.header]}>Score</Text>
        <Text style={[tableStyles.cell, tableStyles.header]}>Blend</Text>
        <Text style={[tableStyles.cell, tableStyles.header]}>Radius</Text>
      </View>
      {items.map((it) => (
        <View key={it.id} style={tableStyles.row}>
          <Text style={[tableStyles.cell, tableStyles.nameCell]} numberOfLines={1}>
            {it.name}
          </Text>
          <Text style={tableStyles.cell}>{it.score.toFixed(2)}</Text>
          <Text style={tableStyles.cell}>{it.blended.toFixed(3)}</Text>
          <Text style={tableStyles.cell}>{it.radius.toFixed(1)}</Text>
        </View>
      ))}
    </View>
  );
}

const tableStyles = StyleSheet.create({
  wrap: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.borderLight,
    paddingBottom: 4,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 3,
  },
  cell: {
    ...Typography.caption,
    color: Colors.light.text,
    width: 52,
    textAlign: "right",
  },
  nameCell: {
    flex: 1,
    textAlign: "left",
  },
  header: {
    fontWeight: "700",
    color: Colors.light.textSecondary,
  },
});

// ---------------------------------------------------------------------------
// Draft config — live editing state, separate from saved config
// ---------------------------------------------------------------------------

function configsEqual(a: ThreadActivityConfig, b: ThreadActivityConfig): boolean {
  return (
    a.halfLifeDays === b.halfLifeDays &&
    a.cutoffDays === b.cutoffDays &&
    a.spread === b.spread &&
    a.anchorRate === b.anchorRate &&
    a.relativeWeight === b.relativeWeight &&
    a.minRadius === b.minRadius &&
    a.maxRadius === b.maxRadius
  );
}

// ---------------------------------------------------------------------------
// Bridge: real data -> ThreadInput[]
// ---------------------------------------------------------------------------

/** Group touchpoints by threadId and convert timestamps to Dates. */
function buildThreadInputs(
  threadIds: string[],
  touchpoints: { threadId: string; timestamp: string }[],
): ThreadInput[] {
  const byThread = new Map<string, Date[]>();
  for (const id of threadIds) byThread.set(id, []);
  for (const tp of touchpoints) {
    const arr = byThread.get(tp.threadId);
    if (arr) arr.push(new Date(tp.timestamp));
  }
  return threadIds.map((id) => ({ id, touchpoints: byThread.get(id) ?? [] }));
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function TuneV2Screen() {
  const router = useRouter();
  const { areas, isLoading, isError, error, refetch } = useActiveThreadsByLifeArea();
  const { config: savedConfig, save: persistConfig } = useActivityConfig();

  // Local draft — initialized from saved config, editable without persisting
  const [draft, setDraft] = useState<ThreadActivityConfig>({ ...savedConfig });
  const isDirty = !configsEqual(draft, savedConfig);

  // Re-sync draft when the saved config changes externally (e.g. first load from storage)
  useEffect(() => {
    setDraft((prev) => (configsEqual(prev, savedConfig) ? prev : { ...savedConfig }));
  }, [savedConfig]);

  const update = useCallback(
    <K extends keyof ThreadActivityConfig>(key: K, value: ThreadActivityConfig[K]) => {
      setDraft((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleSave = useCallback(() => {
    persistConfig(draft);
  }, [draft, persistConfig]);

  const handleResetToDefaults = useCallback(() => {
    setDraft({ ...DEFAULT_CONFIG });
  }, []);

  const handleResetToSaved = useCallback(() => {
    setDraft({ ...savedConfig });
  }, [savedConfig]);

  // Fetch touchpoints for the cutoff window (use a generous fetch window)
  const recentQuery = useRecentTouchpoints(draft.cutoffDays);
  const touchpoints = useMemo(
    () =>
      recentQuery.data?.data?.map((tp) => ({
        threadId: tp.threadId,
        timestamp: tp.timestamp,
      })) ?? [],
    [recentQuery.data?.data],
  );

  // ─── By life area ────────────────────────────────────────
  const byLifeAreaItems: ActivityCircleItem[] = useMemo(() => {
    if (areas.length === 0) return [];
    const threadInputs = areas.map((area) => {
      const threadIds = area.threads.map((t) => t.id);
      const areaTouchpoints = touchpoints.filter((tp) => threadIds.includes(tp.threadId));
      return {
        id: area.id ?? area.name,
        touchpoints: areaTouchpoints.map((tp) => new Date(tp.timestamp)),
      };
    });
    const circles = computeThreadCircles(threadInputs, new Date(), draft);
    return circles.map((c, i) => ({
      ...c,
      name: areas[i].name,
      color: areas[i].color,
    }));
  }, [areas, touchpoints, draft]);

  // ─── By thread (selected life area) ─────────────────────
  const [selectedAreaIndex, setSelectedAreaIndex] = useState(0);
  const selectedArea: LifeAreaGroup | null = areas[selectedAreaIndex] ?? areas[0] ?? null;

  const byThreadItems: ActivityCircleItem[] = useMemo(() => {
    if (!selectedArea) return [];
    const activeThreads = selectedArea.threads.filter((t) => t.state === "active");
    if (activeThreads.length <= 1) return [];
    const inputs = buildThreadInputs(
      activeThreads.map((t) => t.id),
      touchpoints,
    );
    const circles = computeThreadCircles(inputs, new Date(), draft);
    return circles.map((c, i) => ({
      ...c,
      name: activeThreads[i].name,
      color: selectedArea.color,
    }));
  }, [selectedArea, touchpoints, draft]);

  if (isLoading) {
    return (
      <View style={styles.screen}>
        <LoadingView message="Loading..." />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.screen}>
        <ErrorView
          message={error?.message ?? "Couldn't load data"}
          onRetry={() => refetch()}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Viz tuning</Text>
      <Text style={styles.subtitle}>
        Adjust the circle visualization algorithm. Changes preview live below
        but only apply to the real screens when you tap Save.
      </Text>

      {/* Scoring */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Scoring</Text>
        <View style={styles.card}>
          <ParamRow
            label="halfLifeDays"
            value={draft.halfLifeDays}
            onChange={(v) => update("halfLifeDays", v)}
            min={1}
            max={90}
            step={1}
            hint="Days until a touchpoint's weight halves. Low = recency-biased."
          />
          <ParamRow
            label="cutoffDays"
            value={draft.cutoffDays}
            onChange={(v) => update("cutoffDays", v)}
            min={7}
            max={365}
            step={1}
            hint="Ignore touchpoints older than this."
          />
        </View>
      </View>

      {/* Compression */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Compression</Text>
        <View style={styles.card}>
          <ParamRow
            label="spread"
            value={draft.spread}
            onChange={(v) => update("spread", v)}
            min={0.1}
            max={1}
            hint="Power exponent. 1 = linear, 0.5 = sqrt, 0.3 = heavy compression."
          />
        </View>
      </View>

      {/* Absolute reference */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Absolute reference</Text>
        <View style={styles.card}>
          <ParamRow
            label="anchorRate"
            value={draft.anchorRate}
            onChange={(v) => update("anchorRate", v)}
            min={0.1}
            max={3}
            hint="Touchpoints/day = 'fully active'. Higher = harder to fill circles."
          />
          <ParamRow
            label="relativeWeight"
            value={draft.relativeWeight}
            onChange={(v) => update("relativeWeight", v)}
            min={0}
            max={1}
            hint="0 = purely absolute, 1 = purely relative (most active always max)."
          />
        </View>
      </View>

      {/* Circle sizing */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Circle sizing (px)</Text>
        <View style={styles.card}>
          <ParamRow
            label="minRadius"
            value={draft.minRadius}
            onChange={(v) => update("minRadius", v)}
            min={8}
            max={60}
            step={1}
            hint="Floor size even for zero-activity threads."
          />
          <ParamRow
            label="maxRadius"
            value={draft.maxRadius}
            onChange={(v) => update("maxRadius", v)}
            min={40}
            max={160}
            step={1}
            hint="Ceiling size for the most active thread."
          />
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actionRow}>
        <Pressable
          onPress={handleSave}
          style={[styles.actionButton, styles.saveButton, !isDirty && styles.actionButtonDisabled]}
          disabled={!isDirty}
        >
          <Text style={[styles.saveLabel, !isDirty && styles.actionLabelDisabled]}>
            {isDirty ? "Save" : "Saved"}
          </Text>
        </Pressable>
        <Pressable onPress={handleResetToSaved} style={styles.actionButton} disabled={!isDirty}>
          <Text style={[styles.actionLabel, !isDirty && styles.actionLabelDisabled]}>
            Revert
          </Text>
        </Pressable>
        <Pressable onPress={handleResetToDefaults} style={styles.actionButton}>
          <Text style={styles.actionLabel}>Defaults</Text>
        </Pressable>
      </View>

      {/* Preview: By life area */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preview: by life area</Text>
        {byLifeAreaItems.length === 0 ? (
          <Text style={styles.emptyHint}>No life areas or all filtered.</Text>
        ) : (
          <>
            <ActivityCircleViz
              items={byLifeAreaItems}
              maxConfigRadius={draft.maxRadius}
              onSelect={(id) => router.push(`/life-area/${id}`)}
              subtitle="Tap circle to open life area"
            />
            <ScoreTable items={byLifeAreaItems} />
          </>
        )}
      </View>

      {/* Preview: By thread (one area) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preview: by thread</Text>
        {areas.length === 0 ? (
          <Text style={styles.emptyHint}>No life areas.</Text>
        ) : (
          <>
            <View style={styles.pickerRow}>
              <Text style={styles.pickerLabel}>Life area:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.picker}>
                {areas.map((area, idx) => (
                  <Pressable
                    key={area.id ?? area.name}
                    onPress={() => setSelectedAreaIndex(idx)}
                    style={[
                      styles.pickerChip,
                      selectedAreaIndex === idx && styles.pickerChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerChipText,
                        selectedAreaIndex === idx && styles.pickerChipTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {area.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            {byThreadItems.length <= 1 ? (
              <Text style={styles.emptyHint}>
                Need 2+ active threads in this area to show bubbles.
              </Text>
            ) : (
              <>
                <ActivityCircleViz
                  items={byThreadItems}
              maxConfigRadius={draft.maxRadius}
              onSelect={(id) => router.push(`/thread/${id}`)}
                  subtitle={`Threads in ${selectedArea?.name ?? ""}`}
                />
                <ScoreTable items={byThreadItems} />
              </>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: Spacing.screenPadding,
    paddingBottom: Spacing.screenBottomPadding,
  },
  title: {
    ...Typography.title,
    color: Colors.light.text,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    overflow: "hidden",
  },
  actionRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  actionButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: 8,
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  saveButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 8,
  },
  saveLabel: {
    ...Typography.bodyEmphasis,
    color: "#ffffff",
  },
  actionLabel: {
    ...Typography.body,
    color: Colors.light.tint,
  },
  actionLabelDisabled: {
    color: Colors.light.textMuted,
  },
  emptyHint: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    padding: Spacing.md,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  pickerLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  picker: {
    flex: 1,
  },
  pickerChip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    marginRight: Spacing.sm,
  },
  pickerChipSelected: {
    backgroundColor: Colors.light.tint,
  },
  pickerChipText: {
    ...Typography.caption,
    color: Colors.light.text,
  },
  pickerChipTextSelected: {
    color: "#fff",
  },
});
