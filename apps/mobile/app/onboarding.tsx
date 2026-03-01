/**
 * Onboarding wizard — shown on first launch when user has zero threads.
 *
 * Steps:
 *  1. welcome     — App name + philosophy + "Get started"
 *  2. life-areas  — Multi-select area suggestions + custom input
 *  3. threads     — Suggestion chips per area + custom thread input
 *
 * On completion, creates all selected life areas + threads, then
 * navigates to the main app. "Skip setup" is available on steps 2 and 3.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import Svg, { Circle } from "react-native-svg";

import Colors, { LifeAreaColors } from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { getLifeAreaColor } from "@/lib/life-areas";
import { setOnboardingCompleted } from "@/lib/onboarding-storage";
import { useCreateThread } from "@/hooks/use-threads";
import { useCreateLifeArea } from "@/hooks/use-life-areas";
import { useQueryClient } from "@tanstack/react-query";
import { threadKeys } from "@/hooks/use-threads";
import { lifeAreaKeys } from "@/hooks/use-life-areas";

// ─── App name letter colors (matches TendTitle in header) ───────────────────

const APP_NAME_COLORS = [
  LifeAreaColors[1].accent, // T — rose
  LifeAreaColors[2].accent, // e — ocean
  LifeAreaColors[4].accent, // n — lavender
  LifeAreaColors[6].accent, // d — teal
] as const;

// ─── Suggestion data ────────────────────────────────────────────────────────

const AREA_SUGGESTIONS = [
  { name: "Work", color: "ocean" },
  { name: "Health", color: "sage" },
  { name: "Hobbies", color: "amber" },
  { name: "Learning", color: "lavender" },
  { name: "Creative", color: "rose" },
  { name: "Home", color: "terra" },
  { name: "Social", color: "teal" },
  { name: "Finance", color: "forest" },
  { name: "Self Care", color: "plum" },
] as const;

const THREAD_SUGGESTIONS: Record<string, string[]> = {
  Work: ["Side project", "Career growth", "Team initiative"],
  Health: ["Exercise", "Yoga", "Running"],
  Hobbies: ["Reading", "Gaming", "Crafts"],
  Creative: ["Writing", "Music", "Drawing"],
  Home: ["Home projects", "Garden", "Cooking"],
  Social: ["Family", "Friendships", "Volunteering"],
  "Self Care": ["Journaling", "Meditation", "Rest and recovery"],
};

type Step = "welcome" | "life-areas" | "threads";

// ─── Welcome step (app name, how it works — animate through mock app screens) ─

const WELCOME_STEP_LABELS = ["1. Create threads", "2. Log touches", "3. See your continuity"];

const WELCOME_CYCLE_MS = 4200;

/** Frame 1: Mock "Create threads" — threads grouped by life area (like All Threads). */
function WelcomeMockCreateThreads() {
  const areas = [
    {
      name: "Hobbies",
      color: LifeAreaColors[1].accent,
      threads: ["Guitar", "Reading"],
    },
    {
      name: "Health",
      color: LifeAreaColors[2].accent,
      threads: ["Running", "Yoga"],
    },
  ];
  return (
    <View style={styles.welcomeMockScreen}>
      <Text style={styles.welcomeMockScreenTitle}>Your threads</Text>
      {areas.map((area) => (
        <View key={area.name} style={styles.welcomeMockAreaBlock}>
          <View style={styles.welcomeMockAreaHeader}>
            <View style={[styles.welcomeMockAreaDot, { backgroundColor: area.color }]} />
            <Text style={styles.welcomeMockAreaName}>{area.name}</Text>
          </View>
          <View style={styles.welcomeMockChips}>
            {area.threads.map((t) => (
              <View
                key={t}
                style={[
                  styles.welcomeMockChip,
                  { borderLeftColor: area.color, backgroundColor: area.color + "18" },
                ]}
              >
                <Text style={styles.welcomeMockChipText}>{t}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Frame 2: Mock "Log touches" — looks like thread detail with Log + Quick touch. */
function WelcomeMockLogTouches() {
  return (
    <View style={styles.welcomeMockScreen}>
      <View style={[styles.welcomeMockHero, { borderLeftColor: LifeAreaColors[1].accent }]}>
        <Text style={styles.welcomeMockHeroName}>Guitar</Text>
        <Text style={styles.welcomeMockHeroMeta}>Tap to record a touch</Text>
      </View>
      <View style={styles.welcomeMockPrimary}>
        <View style={styles.welcomeMockLogBtn}>
          <Text style={styles.welcomeMockLogBtnText}>Log</Text>
        </View>
        <View style={styles.welcomeMockQuickBtn}>
          <Text style={styles.welcomeMockQuickBtnText}>Quick touch</Text>
        </View>
      </View>
    </View>
  );
}

/** Frame 3: Mock "See your continuity" — matches homepage viz (grey circle + packed bubbles with labels). */
const WELCOME_VIZ_SIZE = 200;
const WELCOME_VIZ_VIEWBOX = 100;
const WELCOME_VIZ_REF_COLOR = "#f0f0f0";
const WELCOME_VIZ_FILL_OPACITY = 0.68;

function WelcomeMockContinuity() {
  // Hand-placed circles — life areas (like homepage viz)
  const bubbles = [
    { cx: 0, cy: -2, r: 32, color: LifeAreaColors[1].accent, label: "Hobbies" },
    { cx: -42, cy: 12, r: 24, color: LifeAreaColors[4].accent, label: "Creative" },
    { cx: 38, cy: 18, r: 26, color: LifeAreaColors[2].accent, label: "Health" },
    { cx: -28, cy: 38, r: 20, color: LifeAreaColors[6].accent, label: "Social" },
    { cx: 40, cy: -32, r: 22, color: LifeAreaColors[0].accent, label: "Work" },
  ];
  const refR = WELCOME_VIZ_VIEWBOX * 0.82;
  const vb = WELCOME_VIZ_VIEWBOX;
  return (
    <View style={styles.welcomeMockScreen}>
      <View style={styles.welcomeMockVizSvgWrap}>
        <Svg
          width={WELCOME_VIZ_SIZE}
          height={WELCOME_VIZ_SIZE}
          viewBox={`${-vb} ${-vb} ${vb * 2} ${vb * 2}`}
        >
          <Circle cx={0} cy={0} r={refR} fill={WELCOME_VIZ_REF_COLOR} fillOpacity={1} />
          {bubbles.map((b, i) => (
            <Circle
              key={i}
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill={b.color}
              fillOpacity={WELCOME_VIZ_FILL_OPACITY}
              stroke={b.color}
              strokeWidth={1}
              strokeOpacity={0.3}
            />
          ))}
        </Svg>
        <View style={styles.welcomeMockVizLabels} pointerEvents="none">
          {bubbles.map((b, i) => {
            const scale = WELCOME_VIZ_SIZE / (vb * 2);
            const px = (b.cx + vb) * scale;
            const py = (b.cy + vb) * scale;
            const box = Math.max(44, b.r * scale * 0.9);
            return (
              <Text
                key={i}
                style={[
                  styles.welcomeMockVizLabelText,
                  {
                    left: px - box / 2,
                    top: py - 12,
                    width: box,
                    fontSize: 12,
                  },
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {b.label}
              </Text>
            );
          })}
        </View>
      </View>
      <Text style={styles.welcomeMockVizCaption}>Your continuity at a glance</Text>
    </View>
  );
}

function WelcomeStep({
  onGetStarted,
  onSkip,
}: {
  onGetStarted: () => void;
  onSkip: () => void;
}) {
  const [step, setStep] = useState(0);
  const op0 = useRef(new Animated.Value(1)).current;
  const op1 = useRef(new Animated.Value(0)).current;
  const op2 = useRef(new Animated.Value(0)).current;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setStep((s) => (s + 1) % 3);
    }, WELCOME_CYCLE_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleDotPress = useCallback((i: number) => {
    setStep(i);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setStep((s) => (s + 1) % 3);
    }, WELCOME_CYCLE_MS);
  }, []);

  useEffect(() => {
    const duration = 500;
    if (step === 0) {
      Animated.parallel([
        Animated.timing(op0, { toValue: 1, duration, useNativeDriver: true }),
        Animated.timing(op1, { toValue: 0, duration, useNativeDriver: true }),
        Animated.timing(op2, { toValue: 0, duration, useNativeDriver: true }),
      ]).start();
    } else if (step === 1) {
      Animated.parallel([
        Animated.timing(op0, { toValue: 0, duration, useNativeDriver: true }),
        Animated.timing(op1, { toValue: 1, duration, useNativeDriver: true }),
        Animated.timing(op2, { toValue: 0, duration, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(op0, { toValue: 0, duration, useNativeDriver: true }),
        Animated.timing(op1, { toValue: 0, duration, useNativeDriver: true }),
        Animated.timing(op2, { toValue: 1, duration, useNativeDriver: true }),
      ]).start();
    }
  }, [step, op0, op1, op2]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.welcomeContainer}>
        <View style={styles.welcomeContent}>
          <View style={styles.appName}>
            {["T", "e", "n", "d"].map((letter, i) => (
              <Text key={i} style={[styles.appNameLetter, { color: APP_NAME_COLORS[i] }]}>
                {letter}
              </Text>
            ))}
          </View>
          <Text style={styles.tagline}>
            No streaks. No guilt.{"\n"}Just pick up where you left off.
          </Text>

          <Text style={styles.welcomeHowItWorksTitle}>How it works</Text>
          <View style={styles.welcomeMockContainer}>
            <Animated.View style={[styles.welcomeMockFrame, { opacity: op0 }]}>
              <WelcomeMockCreateThreads />
            </Animated.View>
            <Animated.View style={[styles.welcomeMockFrame, { opacity: op1 }]}>
              <WelcomeMockLogTouches />
            </Animated.View>
            <Animated.View style={[styles.welcomeMockFrame, { opacity: op2 }]}>
              <WelcomeMockContinuity />
            </Animated.View>
          </View>
          <View style={styles.welcomeStepDots}>
            {[0, 1, 2].map((i) => (
              <Pressable
                key={i}
                onPress={() => handleDotPress(i)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={({ pressed }) => [
                  styles.welcomeStepDot,
                  i === step && styles.welcomeStepDotActive,
                  pressed && styles.welcomeStepDotPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Step ${i + 1} of 3`}
              />
            ))}
          </View>
          <View style={styles.welcomeStepLabelWrap}>
            <Text style={styles.welcomeStepLabel}>{WELCOME_STEP_LABELS[step]}</Text>
          </View>
        </View>
        <View style={styles.welcomeActions}>
          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            onPress={onGetStarted}
          >
            <Text style={styles.primaryButtonText}>Get started</Text>
          </Pressable>
          <Pressable style={styles.skipButton} onPress={onSkip}>
            <Text style={styles.skipText}>Skip setup</Text>
          </Pressable>
        </View>
      </View>
    </>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const createLifeArea = useCreateLifeArea();
  const createThread = useCreateThread();

  const [step, setStep] = useState<Step>("welcome");

  // Life area selections
  const [selectedAreas, setSelectedAreas] = useState<Set<string>>(new Set());
  const [customAreaInput, setCustomAreaInput] = useState("");
  const [customAreas, setCustomAreas] = useState<string[]>([]);

  // Thread selections (per area)
  const [selectedThreads, setSelectedThreads] = useState<Map<string, Set<string>>>(new Map());
  const [customThreadInputs, setCustomThreadInputs] = useState<Map<string, string>>(new Map());
  const [confirmedCustomThreads, setConfirmedCustomThreads] = useState<Map<string, string[]>>(new Map());

  // Creation state
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ─── Life area handlers ─────────────────────────────────────

  const toggleArea = useCallback((name: string) => {
    setSelectedAreas((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  }, []);

  const addCustomArea = useCallback(() => {
    const trimmed = customAreaInput.trim();
    if (!trimmed) return;
    setCustomAreas((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setCustomAreaInput("");
  }, [customAreaInput]);

  const removeCustomArea = useCallback((name: string) => {
    setCustomAreas((prev) => prev.filter((a) => a !== name));
  }, []);

  // ─── Thread handlers ────────────────────────────────────────

  const toggleThread = useCallback((areaName: string, threadName: string) => {
    setSelectedThreads((prev) => {
      const next = new Map(prev);
      const areaSet = new Set(next.get(areaName) ?? []);
      if (areaSet.has(threadName)) {
        areaSet.delete(threadName);
      } else {
        areaSet.add(threadName);
      }
      next.set(areaName, areaSet);
      return next;
    });
  }, []);

  const setCustomThreadInput = useCallback((areaName: string, value: string) => {
    setCustomThreadInputs((prev) => new Map(prev).set(areaName, value));
  }, []);

  const addCustomThread = useCallback(
    (areaName: string) => {
      const input = customThreadInputs.get(areaName)?.trim() ?? "";
      if (!input) return;
      setConfirmedCustomThreads((prev) => {
        const next = new Map(prev);
        const existing = next.get(areaName) ?? [];
        if (!existing.includes(input)) {
          next.set(areaName, [...existing, input]);
        }
        return next;
      });
      setCustomThreadInputs((prev) => new Map(prev).set(areaName, ""));
    },
    [customThreadInputs]
  );

  const removeConfirmedThread = useCallback((areaName: string, threadName: string) => {
    setConfirmedCustomThreads((prev) => {
      const next = new Map(prev);
      next.set(areaName, (next.get(areaName) ?? []).filter((t) => t !== threadName));
      return next;
    });
  }, []);

  // ─── Creation ───────────────────────────────────────────────

  const handleCreate = useCallback(async () => {
    setIsCreating(true);
    setError(null);

    try {
      const allAreaNames = [
        ...Array.from(selectedAreas),
        ...customAreas.filter((a) => a.trim()),
      ];

      // Create life areas and collect their IDs
      const areaIdMap = new Map<string, string>();
      for (const areaName of allAreaNames) {
        const suggestion = AREA_SUGGESTIONS.find((a) => a.name === areaName);
        const response = await createLifeArea.mutateAsync({
          name: areaName,
          ...(suggestion?.color ? { color: suggestion.color } : {}),
        });
        areaIdMap.set(areaName, response.data.id);
      }

      // Create threads for each area; capture first thread id for first-run tutorial
      let firstThreadId: string | null = null;
      for (const areaName of allAreaNames) {
        const areaId = areaIdMap.get(areaName);
        const suggestions = Array.from(selectedThreads.get(areaName) ?? []);
        const confirmed = confirmedCustomThreads.get(areaName) ?? [];
        const currentInput = customThreadInputs.get(areaName)?.trim();

        const allThreadNames = [
          ...suggestions,
          ...confirmed,
          ...(currentInput ? [currentInput] : []),
        ];

        for (const threadName of allThreadNames) {
          const res = await createThread.mutateAsync({
            name: threadName,
            state: "active",
            ...(areaId ? { lifeAreaId: areaId } : {}),
          });
          if (!firstThreadId) firstThreadId = res.data.id;
        }
      }

      await setOnboardingCompleted();
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
      queryClient.invalidateQueries({ queryKey: lifeAreaKeys.lists() });
      if (firstThreadId) {
        router.replace(`/thread/${firstThreadId}?firstRun=1`);
      } else {
        router.replace("/(tabs)");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong — try again");
      setIsCreating(false);
    }
  }, [
    selectedAreas,
    customAreas,
    selectedThreads,
    confirmedCustomThreads,
    customThreadInputs,
    createLifeArea,
    createThread,
    queryClient,
    router,
  ]);

  const goToApp = useCallback(async () => {
    await setOnboardingCompleted();
    queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
    queryClient.invalidateQueries({ queryKey: lifeAreaKeys.lists() });
    router.replace("/(tabs)");
  }, [queryClient, router]);

  const allAreaNames = [...Array.from(selectedAreas), ...customAreas];

  // ─── Welcome step ────────────────────────────────────────────

  if (step === "welcome") {
    return (
      <WelcomeStep onGetStarted={() => setStep("life-areas")} onSkip={goToApp} />
    );
  }

  // ─── Life areas step ─────────────────────────────────────────

  if (step === "life-areas") {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Pressable style={styles.backButton} onPress={() => setStep("welcome")}>
              <FontAwesome name="chevron-left" size={12} color={Colors.light.textSecondary} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>

            <Text style={styles.stepTitle}>What areas of life{"\n"}are you tending?</Text>
            <Text style={styles.stepSubtitle}>
              Tap what resonates — you can always change this later.
            </Text>

            {/* Suggestion chips */}
            <View style={styles.chipsWrap}>
              {AREA_SUGGESTIONS.map((area) => {
                const isSelected = selectedAreas.has(area.name);
                const color = LifeAreaColors.find((c) => c.name === area.color) ?? LifeAreaColors[0];
                return (
                  <Pressable
                    key={area.name}
                    style={[
                      styles.areaChip,
                      { borderColor: color.accent + "60" },
                      isSelected && { backgroundColor: color.tint, borderColor: color.accent },
                    ]}
                    onPress={() => toggleArea(area.name)}
                  >
                    <View style={[styles.chipDot, { backgroundColor: color.accent }]} />
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && { color: color.accent, fontWeight: "600" },
                      ]}
                    >
                      {area.name}
                    </Text>
                    {isSelected ? (
                      <FontAwesome
                        name="check"
                        size={11}
                        color={color.accent}
                        style={styles.chipCheck}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {/* Confirmed custom areas — styled like selected default chips */}
            {customAreas.length > 0 ? (
              <View style={styles.chipsWrap}>
                {customAreas.map((area) => {
                  const color = getLifeAreaColor(area);
                  return (
                    <View
                      key={area}
                      style={[
                        styles.areaChip,
                        { backgroundColor: color.tint, borderColor: color.accent },
                      ]}
                    >
                      <View style={[styles.chipDot, { backgroundColor: color.accent }]} />
                      <Text style={[styles.chipText, { color: color.accent, fontWeight: "600" }]}>
                        {area}
                      </Text>
                      <FontAwesome
                        name="check"
                        size={11}
                        color={color.accent}
                        style={styles.chipCheck}
                      />
                      <Pressable
                        onPress={() => removeCustomArea(area)}
                        hitSlop={8}
                        style={styles.customChipRemove}
                      >
                        <FontAwesome name="times" size={11} color={color.accent} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Custom area input */}
            <View style={styles.customInputRow}>
              <TextInput
                style={styles.customInput}
                placeholder="Add your own area…"
                placeholderTextColor={Colors.light.textMuted}
                value={customAreaInput}
                onChangeText={setCustomAreaInput}
                onSubmitEditing={addCustomArea}
                returnKeyType="done"
                autoCapitalize="sentences"
                maxLength={50}
              />
              {customAreaInput.trim() ? (
                <Pressable style={styles.customInputConfirm} onPress={addCustomArea}>
                  <FontAwesome name="check" size={14} color="#fff" />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.actionArea}>
              <Pressable
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                onPress={() => {
                  if (customAreaInput.trim()) addCustomArea();
                  setStep("threads");
                }}
              >
                <Text style={styles.primaryButtonText}>Next</Text>
              </Pressable>
              <Pressable style={styles.skipButton} onPress={goToApp}>
                <Text style={styles.skipText}>Skip setup</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </>
    );
  }

  // ─── Threads step ─────────────────────────────────────────────

  const hasAreas = allAreaNames.length > 0;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable style={styles.backButton} onPress={() => setStep("life-areas")}>
            <FontAwesome name="chevron-left" size={12} color={Colors.light.textSecondary} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>

          <Text style={styles.stepTitle}>What are you{"\n"}working on?</Text>
          <Text style={styles.stepSubtitle}>
            Select anything that resonates — even one is enough.
          </Text>

          {!hasAreas ? (
            <View style={styles.emptyAreas}>
              <Text style={styles.emptyAreasText}>No areas selected</Text>
              <Text style={styles.emptyAreasHint}>
                Go back to pick some, or jump in and add threads from the main screen later.
              </Text>
              <Pressable
                style={[styles.secondaryButton, { marginTop: Spacing.lg }]}
                onPress={() => setStep("life-areas")}
              >
                <Text style={styles.secondaryButtonText}>Back to areas</Text>
              </Pressable>
            </View>
          ) : (
            allAreaNames.map((areaName) => {
              const suggestion = AREA_SUGGESTIONS.find((a) => a.name === areaName);
              const color =
                LifeAreaColors.find((c) => c.name === suggestion?.color) ?? LifeAreaColors[0];
              const suggestions = THREAD_SUGGESTIONS[areaName] ?? [];
              const areaSelected = selectedThreads.get(areaName) ?? new Set<string>();
              const confirmed = confirmedCustomThreads.get(areaName) ?? [];
              const currentInput = customThreadInputs.get(areaName) ?? "";

              return (
                <View key={areaName} style={styles.areaSection}>
                  <View style={[styles.areaSectionHeader, { borderLeftColor: color.accent }]}>
                    <Text style={styles.areaSectionTitle}>{areaName}</Text>
                  </View>

                  {suggestions.length > 0 ? (
                    <View style={styles.chipsWrap}>
                      {suggestions.map((threadName) => {
                        const isSelected = areaSelected.has(threadName);
                        return (
                          <Pressable
                            key={threadName}
                            style={[
                              styles.threadChip,
                              {
                                borderColor: isSelected ? color.accent : Colors.light.border,
                              },
                              isSelected && { backgroundColor: color.tint },
                            ]}
                            onPress={() => toggleThread(areaName, threadName)}
                          >
                            <Text
                              style={[
                                styles.threadChipText,
                                isSelected && { color: color.accent, fontWeight: "600" },
                              ]}
                            >
                              {threadName}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}

                  {/* Confirmed custom threads */}
                  {confirmed.length > 0 ? (
                    <View style={styles.customChipsRow}>
                      {confirmed.map((t) => (
                        <View
                          key={t}
                          style={[
                            styles.customChip,
                            { borderColor: color.accent + "60", backgroundColor: color.tint },
                          ]}
                        >
                          <Text style={[styles.customChipText, { color: color.accent }]}>{t}</Text>
                          <Pressable
                            onPress={() => removeConfirmedThread(areaName, t)}
                            hitSlop={8}
                            style={{ marginLeft: Spacing.xs }}
                          >
                            <FontAwesome name="times" size={12} color={color.accent} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {/* Custom thread input */}
                  <View style={styles.customInputRow}>
                    <TextInput
                      style={styles.customInput}
                      placeholder="Add my own…"
                      placeholderTextColor={Colors.light.textMuted}
                      value={currentInput}
                      onChangeText={(v) => setCustomThreadInput(areaName, v)}
                      onSubmitEditing={() => addCustomThread(areaName)}
                      returnKeyType="done"
                      autoCapitalize="sentences"
                      maxLength={100}
                    />
                    {currentInput.trim() ? (
                      <Pressable
                        style={styles.customInputConfirm}
                        onPress={() => addCustomThread(areaName)}
                      >
                        <FontAwesome name="check" size={14} color="#fff" />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.actionArea}>
            {hasAreas ? (
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  isCreating && styles.buttonDisabled,
                  pressed && !isCreating && styles.pressed,
                ]}
                onPress={handleCreate}
                disabled={isCreating}
              >
                {isCreating ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Start tending</Text>
                )}
              </Pressable>
            ) : null}
            <Pressable
              style={styles.skipButton}
              onPress={goToApp}
              disabled={isCreating}
            >
              <Text style={[styles.skipText, isCreating && { opacity: 0.4 }]}>
                Skip setup
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // ─── Welcome ─────────────────────────────────────────────────
  welcomeContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
    paddingHorizontal: Spacing.screenPadding,
    justifyContent: "space-between",
    paddingTop: 100,
    paddingBottom: 60,
  },
  welcomeContent: {
    alignItems: "center",
  },
  appName: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  appNameLetter: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: "800",
  },
  tagline: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 28,
  },
  welcomeHowItWorksTitle: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
    marginTop: Spacing.xxl,
    marginBottom: Spacing.sm,
  },
  welcomeMockContainer: {
    width: "100%",
    height: 260,
    position: "relative",
    marginBottom: Spacing.lg,
  },
  welcomeMockFrame: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  welcomeMockScreen: {
    flex: 1,
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.md,
    minHeight: 180,
  },
  welcomeMockScreenTitle: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
    marginBottom: Spacing.sm,
  },
  welcomeMockAreaBlock: {
    marginBottom: Spacing.sm,
  },
  welcomeMockAreaHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  welcomeMockAreaDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  welcomeMockAreaName: {
    ...Typography.metadata,
    color: Colors.light.text,
    fontWeight: "600",
  },
  welcomeMockChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  welcomeMockChip: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    borderRadius: 16,
    borderLeftWidth: 3,
  },
  welcomeMockChipText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "500",
  },
  welcomeMockHero: {
    borderLeftWidth: 4,
    paddingLeft: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  welcomeMockHeroName: {
    ...Typography.hero,
    fontSize: 22,
    color: Colors.light.text,
  },
  welcomeMockHeroMeta: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginTop: 2,
  },
  welcomeMockPrimary: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  welcomeMockLogBtn: {
    backgroundColor: Colors.light.tint,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.cardRadius,
  },
  welcomeMockLogBtnText: {
    ...Typography.bodyEmphasis,
    color: "#fff",
    fontSize: 14,
  },
  welcomeMockQuickBtn: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.cardRadius,
  },
  welcomeMockQuickBtnText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    fontSize: 14,
  },
  welcomeMockVizSvgWrap: {
    width: WELCOME_VIZ_SIZE,
    height: WELCOME_VIZ_SIZE,
    alignSelf: "center",
    position: "relative",
  },
  welcomeMockVizLabels: {
    position: "absolute",
    left: 0,
    top: 0,
    width: WELCOME_VIZ_SIZE,
    height: WELCOME_VIZ_SIZE,
  },
  welcomeMockVizLabelText: {
    position: "absolute",
    textAlign: "center",
    color: Colors.light.text,
    fontWeight: "600",
    overflow: "hidden",
  },
  welcomeMockVizCaption: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    alignSelf: "center",
  },
  welcomeStepDots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  welcomeStepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.border,
  },
  welcomeStepDotActive: {
    backgroundColor: Colors.light.tint,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  welcomeStepDotPressed: {
    opacity: 0.7,
  },
  welcomeStepLabelWrap: {
    backgroundColor: Colors.light.surface,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: Spacing.cardRadius,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.borderLight,
  },
  welcomeStepLabel: {
    ...Typography.sectionHeader,
    fontSize: 17,
    color: Colors.light.textSecondary,
    fontWeight: "600",
    textAlign: "center",
  },
  welcomeActions: {
    gap: Spacing.md,
  },

  // ─── Wizard layout ───────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.xxxl * 2,
    paddingBottom: 60,
  },

  // ─── Back button ─────────────────────────────────────────────
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xxl,
    alignSelf: "flex-start",
  },
  backText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },

  // ─── Step headings ───────────────────────────────────────────
  stepTitle: {
    ...Typography.title,
    color: Colors.light.text,
    marginBottom: Spacing.sm,
  },
  stepSubtitle: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.xxl,
    lineHeight: 24,
  },

  // ─── Area chips (life areas step) ────────────────────────────
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  areaChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: Colors.light.surface,
    gap: Spacing.sm,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "500",
  },
  chipCheck: {
    marginLeft: 2,
  },
  customChipRemove: {
    marginLeft: 2,
  },

  // ─── Custom chips (confirmed items) ──────────────────────────
  customChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  customChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  customChipText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },

  // ─── Custom input row ─────────────────────────────────────────
  customInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
  },
  customInputConfirm: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.md,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  // ─── Area section (threads step) ─────────────────────────────
  areaSection: {
    marginBottom: Spacing.xxl,
  },
  areaSectionHeader: {
    borderLeftWidth: 3,
    paddingLeft: Spacing.md,
    marginBottom: Spacing.md,
  },
  areaSectionTitle: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },

  // ─── Thread chips ─────────────────────────────────────────────
  threadChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: Colors.light.surface,
  },
  threadChipText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "500",
  },

  // ─── Empty areas state ────────────────────────────────────────
  emptyAreas: {
    alignItems: "center",
    paddingVertical: Spacing.xxxl,
  },
  emptyAreasText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  emptyAreasHint: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },

  // ─── Actions ─────────────────────────────────────────────────
  actionArea: {
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  primaryButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    ...Typography.bodyEmphasis,
    color: "#ffffff",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: Colors.light.tint,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    alignItems: "center",
  },
  secondaryButtonText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
  },
  skipButton: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  skipText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    fontWeight: "500",
  },
  errorText: {
    ...Typography.caption,
    color: Colors.light.danger,
    textAlign: "center",
    marginTop: Spacing.md,
  },
});
