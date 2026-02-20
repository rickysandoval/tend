/**
 * Viz tuning — experiment with thread -> weights -> circles parameters.
 * Uses real data; changes are session-only. Update app constants when happy.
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
import { lifeAreaGroupsToWeights, threadsToWeights } from "@/lib/weight-from-life-areas";
import {
  weightsToVizItems,
  DEFAULT_VIZ_PARAMS,
  type VizParams,
  type VizItem,
} from "@/lib/viz-from-weights";
import { LifeAreaVisualization } from "@/components/LifeAreaVisualization";
import { LoadingView, ErrorView } from "@/components/StateViews";
import type { LifeAreaGroup } from "@/lib/life-areas";

// ---------------------------------------------------------------------------
// Param row — label + number input
// ---------------------------------------------------------------------------

function ParamRow({
  label,
  value,
  onChange,
  min,
  max,
  step = 0.01,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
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
      <Text style={paramStyles.label} numberOfLines={1}>
        {label}
      </Text>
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
  label: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    flex: 1,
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
// Tuning state — keep params in one object, sync param row with initial
// ---------------------------------------------------------------------------

function useTuningParams() {
  const [params, setParams] = useState<VizParams>(DEFAULT_VIZ_PARAMS);
  const [windowDays, setWindowDays] = useState(14);

  const updateParam = useCallback(<K extends keyof VizParams>(key: K, value: VizParams[K]) => {
    setParams((p) => ({ ...p, [key]: value }));
  }, []);

  const resetToDefaults = useCallback(() => {
    setParams({ ...DEFAULT_VIZ_PARAMS });
    setWindowDays(14);
  }, []);

  return { params, windowDays, setWindowDays, updateParam, resetToDefaults };
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function TuneScreen() {
  const router = useRouter();
  const { areas, isLoading, isError, error, refetch } = useActiveThreadsByLifeArea();
  const { params, windowDays, setWindowDays, updateParam, resetToDefaults } = useTuningParams();
  const recentTouchpointsQuery = useRecentTouchpoints(windowDays);

  const touchpointsForWeight = useMemo(
    () =>
      recentTouchpointsQuery.data?.data?.map((tp) => ({
        threadId: tp.threadId,
        timestamp: tp.timestamp,
      })) ?? [],
    [recentTouchpointsQuery.data?.data]
  );

  // By life area (homepage-style)
  const byLifeAreaWeights = useMemo(() => {
    if (areas.length === 0) return [];
    return lifeAreaGroupsToWeights(areas, {
      touchpoints: touchpointsForWeight,
      windowDays,
    });
  }, [areas, touchpointsForWeight, windowDays]);

  const byLifeAreaItems = useMemo(
    () => weightsToVizItems(byLifeAreaWeights, params),
    [byLifeAreaWeights, params]
  );

  // By thread: show first area's threads (or picker later)
  const [selectedAreaIndex, setSelectedAreaIndex] = useState(0);
  const selectedArea: LifeAreaGroup | null = areas[selectedAreaIndex] ?? areas[0] ?? null;

  const byThreadWeights = useMemo(() => {
    if (!selectedArea || selectedArea.threads.length === 0) return [];
    const activeThreads = selectedArea.threads.filter((t) => t.state === "active");
    if (activeThreads.length <= 1) return [];
    return threadsToWeights(
      activeThreads.map((t) => ({ id: t.id, name: t.name })),
      { touchpoints: touchpointsForWeight, windowDays }
    );
  }, [selectedArea, touchpointsForWeight, windowDays]);

  const byThreadItemsRaw = useMemo(
    () => weightsToVizItems(byThreadWeights, params),
    [byThreadWeights, params]
  );

  const byThreadItems: VizItem[] = useMemo(() => {
    if (!selectedArea) return byThreadItemsRaw;
    return byThreadItemsRaw.map((item) => ({
      ...item,
      color: selectedArea.color,
    }));
  }, [byThreadItemsRaw, selectedArea]);

  const handleSelectLifeArea = useCallback(
    (id: string | null) => {
      if (id == null) return;
      const idx = areas.findIndex((a) => (a.id ?? a.name) === id);
      if (idx >= 0) router.push(`/life-area/${id}`);
    },
    [areas, router]
  );

  if (isLoading) {
    return (
      <View style={styles.screen}>
        <LoadingView message="Loading…" />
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
        Adjust numbers and see the effect below. Session-only; update app constants when happy.
      </Text>

      {/* Weight */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Weight</Text>
        <View style={styles.card}>
          <ParamRow
            label="Window (days)"
            value={windowDays}
            onChange={setWindowDays}
            min={1}
            max={60}
            step={1}
          />
        </View>
      </View>

      {/* Radii */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Radii</Text>
        <View style={styles.card}>
          <ParamRow
            label="minR"
            value={params.minR}
            onChange={(v) => updateParam("minR", v)}
            min={0.05}
            max={0.3}
          />
          <ParamRow
            label="maxR"
            value={params.maxR}
            onChange={(v) => updateParam("maxR", v)}
            min={0.4}
            max={1}
          />
          <ParamRow
            label="minREmpty"
            value={params.minREmpty}
            onChange={(v) => updateParam("minREmpty", v)}
            min={0.05}
            max={0.2}
          />
          <ParamRow
            label="referenceWeightMax"
            value={params.referenceWeightMax}
            onChange={(v) => updateParam("referenceWeightMax", v)}
            min={0.5}
            max={3}
          />
        </View>
      </View>

      {/* Packing */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Packing</Text>
        <View style={styles.card}>
          <ParamRow
            label="padding"
            value={params.padding}
            onChange={(v) => updateParam("padding", v)}
            min={0}
            max={0.1}
          />
          <ParamRow
            label="repulsionIterations"
            value={params.repulsionIterations}
            onChange={(v) => updateParam("repulsionIterations", v)}
            min={0}
            max={30}
            step={1}
          />
          <ParamRow
            label="maxRadiusMultiplier"
            value={params.maxRadiusMultiplier}
            onChange={(v) => updateParam("maxRadiusMultiplier", v)}
            min={1}
            max={2.5}
          />
          <ParamRow
            label="overlapFactor"
            value={params.overlapFactor}
            onChange={(v) => updateParam("overlapFactor", v)}
            min={0.9}
            max={1}
          />
        </View>
      </View>

      <Pressable onPress={resetToDefaults} style={styles.resetButton}>
        <Text style={styles.resetLabel}>Reset to defaults</Text>
      </Pressable>

      {/* Preview: By life area */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preview: by life area</Text>
        {byLifeAreaItems.length === 0 ? (
          <Text style={styles.emptyHint}>No life areas or all filtered.</Text>
        ) : (
          <View style={styles.vizWrap}>
            <LifeAreaVisualization
              items={byLifeAreaItems}
              onSelect={handleSelectLifeArea}
              subtitle="Tap circle to open life area"
            />
          </View>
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
              <View style={styles.vizWrap}>
                <LifeAreaVisualization
                  items={byThreadItems}
                  onSelect={(id) => id != null && router.push(`/thread/${id}`)}
                  subtitle={`Threads in ${selectedArea?.name ?? ""}`}
                />
              </View>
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
  resetButton: {
    alignSelf: "flex-start",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  resetLabel: {
    ...Typography.body,
    color: Colors.light.tint,
  },
  vizWrap: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    overflow: "hidden",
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
