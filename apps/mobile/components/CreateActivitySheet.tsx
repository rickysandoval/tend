/**
 * Create Activity Sheet — modal bottom sheet for creating a new activity.
 *
 * Two-step flow:
 *  1. Fork choice: "Something I'm doing" (active) or "An idea for later" (idea)
 *  2. Name input with confirm button
 *
 * Designed for minimal friction — single text field, one confirm tap.
 * After creation, navigates to the new activity's detail screen.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";

import Colors from "@/constants/Colors";
import { useCreateActivity } from "@/hooks/use-activities";
import type { ActivityState } from "@/lib/api/types";

interface CreateActivitySheetProps {
  visible: boolean;
  onClose: () => void;
}

type Step = "choose" | "name";

export function CreateActivitySheet({
  visible,
  onClose,
}: CreateActivitySheetProps) {
  const router = useRouter();
  const createActivity = useCreateActivity();

  const [step, setStep] = useState<Step>("choose");
  const [selectedState, setSelectedState] = useState<ActivityState>("active");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const nameInputRef = useRef<TextInput>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Animate in when visible
  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      slideAnim.setValue(0);
    }
  }, [visible, slideAnim]);

  // Auto-focus name input when moving to step 2
  useEffect(() => {
    if (step === "name") {
      // Small delay to let the layout settle
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const resetState = useCallback(() => {
    setStep("choose");
    setSelectedState("active");
    setName("");
    setError(null);
    createActivity.reset();
  }, [createActivity]);

  const handleClose = useCallback(() => {
    resetState();
    onClose();
  }, [resetState, onClose]);

  const handleChoose = useCallback(
    (state: ActivityState) => {
      setSelectedState(state);
      setStep("name");
    },
    []
  );

  const handleCreate = useCallback(() => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give it a name — even a short one works");
      return;
    }
    setError(null);

    createActivity.mutate(
      {
        name: trimmed,
        state: selectedState,
      },
      {
        onSuccess: (response) => {
          const newId = response.data.id;
          handleClose();
          // Navigate to new activity detail
          router.push(`/activity/${newId}`);
        },
        onError: (err) => {
          setError(err.message || "Something went wrong — try again");
        },
      }
    );
  }, [name, selectedState, createActivity, handleClose, router]);

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={styles.backdrop} onPress={handleClose} />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY }] }]}
        >
          {step === "choose" ? (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>What would you like to add?</Text>

              <Pressable
                style={styles.choiceButton}
                onPress={() => handleChoose("active")}
              >
                <Text style={styles.choiceEmoji}>🚀</Text>
                <View style={styles.choiceContent}>
                  <Text style={styles.choiceLabel}>Something I'm doing</Text>
                  <Text style={styles.choiceHint}>
                    An activity you're actively working on
                  </Text>
                </View>
              </Pressable>

              <Pressable
                style={styles.choiceButton}
                onPress={() => handleChoose("idea")}
              >
                <Text style={styles.choiceEmoji}>💡</Text>
                <View style={styles.choiceContent}>
                  <Text style={styles.choiceLabel}>An idea for later</Text>
                  <Text style={styles.choiceHint}>
                    Save it on the shelf — it'll be here when you're ready
                  </Text>
                </View>
              </Pressable>

              <Pressable style={styles.cancelButton} onPress={handleClose}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>
                {selectedState === "active"
                  ? "What are you working on?"
                  : "What's the idea?"}
              </Text>

              <TextInput
                ref={nameInputRef}
                style={[styles.nameInput, error ? styles.nameInputError : null]}
                placeholder="Give it a name…"
                placeholderTextColor={Colors.light.textMuted}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (error) setError(null);
                }}
                onSubmitEditing={handleCreate}
                returnKeyType="done"
                autoCapitalize="sentences"
                maxLength={100}
              />

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable
                style={[
                  styles.createButton,
                  (!name.trim() || createActivity.isPending) &&
                    styles.createButtonDisabled,
                ]}
                onPress={handleCreate}
                disabled={createActivity.isPending}
              >
                <Text style={styles.createButtonText}>
                  {createActivity.isPending
                    ? "Creating…"
                    : selectedState === "active"
                      ? "Start tracking"
                      : "Save idea"}
                </Text>
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={() => setStep("choose")}
                disabled={createActivity.isPending}
              >
                <Text style={styles.cancelText}>Back</Text>
              </Pressable>
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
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
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    paddingHorizontal: 20,
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  stepContainer: {
    paddingTop: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.light.text,
    marginBottom: 20,
    textAlign: "center",
  },
  choiceButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  choiceEmoji: {
    fontSize: 28,
    marginRight: 14,
  },
  choiceContent: {
    flex: 1,
  },
  choiceLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.text,
    marginBottom: 2,
  },
  choiceHint: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    marginBottom: 8,
  },
  nameInputError: {
    borderColor: Colors.light.warning,
  },
  errorText: {
    fontSize: 13,
    color: Colors.light.warning,
    marginBottom: 8,
  },
  createButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  createButtonDisabled: {
    opacity: 0.5,
  },
  createButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  cancelButton: {
    alignItems: "center",
    paddingVertical: 14,
    marginTop: 4,
  },
  cancelText: {
    fontSize: 15,
    color: Colors.light.textSecondary,
  },
});
