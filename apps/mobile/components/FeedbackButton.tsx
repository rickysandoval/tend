/**
 * FeedbackButton — draggable floating button + feedback bottom sheet.
 *
 * Rendered in the root layout so it appears on all screens.
 * - Small speech bubble icon, default bottom-left
 * - Draggable via PanResponder, snaps to nearest edge on release
 * - Semi-transparent when idle (~40%), full on touch
 * - Tapping opens a bottom sheet with a text input + send button
 * - Auto-captures current route, app version, platform
 */

import { useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Animated,
  PanResponder,
  Dimensions,
  Platform,
  StyleSheet,
  Keyboard,
  KeyboardAvoidingView,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import Constants from "expo-constants";
import { usePathname } from "expo-router";

import Colors from "@/constants/Colors";
import { Spacing } from "@/constants/Spacing";
import { Typography } from "@/constants/Typography";
import { useSubmitFeedback } from "@/hooks/use-feedback";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BUTTON_SIZE = 44;
const EDGE_MARGIN = 16;
const BOTTOM_OFFSET = 90; // above tab bar

function getScreenDimensions() {
  return Dimensions.get("window");
}

// ---------------------------------------------------------------------------
// FeedbackButton (exported)
// ---------------------------------------------------------------------------

export function FeedbackButton() {
  const [sheetVisible, setSheetVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Position as Animated.ValueXY (default: bottom-left)
  const { width: screenW, height: screenH } = getScreenDimensions();
  const initialX = EDGE_MARGIN;
  const initialY = screenH - BOTTOM_OFFSET - BUTTON_SIZE;

  const pan = useRef(new Animated.ValueXY({ x: initialX, y: initialY })).current;
  const lastPosition = useRef({ x: initialX, y: initialY });

  // Track if gesture actually moved (to distinguish tap from drag)
  const didMove = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 3 || Math.abs(gesture.dy) > 3,
      onPanResponderGrant: () => {
        didMove.current = false;
        setIsDragging(true);
        // Set offset to current position so drag starts from current spot
        pan.setOffset({
          x: lastPosition.current.x,
          y: lastPosition.current.y,
        });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: (_, gesture) => {
        if (Math.abs(gesture.dx) > 3 || Math.abs(gesture.dy) > 3) {
          didMove.current = true;
        }
        Animated.event([null, { dx: pan.x, dy: pan.y }], {
          useNativeDriver: false,
        })(_, gesture);
      },
      onPanResponderRelease: () => {
        pan.flattenOffset();
        setIsDragging(false);

        if (!didMove.current) {
          // It was a tap, not a drag — open feedback sheet
          setSheetVisible(true);
          return;
        }

        // Snap to nearest horizontal edge
        const dims = getScreenDimensions();
        const currentX = (pan.x as unknown as { _value: number })._value;
        const currentY = (pan.y as unknown as { _value: number })._value;

        const snapX =
          currentX + BUTTON_SIZE / 2 < dims.width / 2
            ? EDGE_MARGIN
            : dims.width - BUTTON_SIZE - EDGE_MARGIN;

        // Clamp Y to stay on screen
        const clampedY = Math.max(
          EDGE_MARGIN + 50, // below status bar
          Math.min(currentY, dims.height - BUTTON_SIZE - EDGE_MARGIN)
        );

        lastPosition.current = { x: snapX, y: clampedY };

        Animated.spring(pan, {
          toValue: { x: snapX, y: clampedY },
          useNativeDriver: false,
          friction: 7,
        }).start();
      },
    })
  ).current;

  return (
    <>
      <Animated.View
        style={[
          buttonStyles.container,
          {
            transform: [{ translateX: pan.x }, { translateY: pan.y }],
            opacity: isDragging ? 1 : 0.45,
          },
        ]}
        {...panResponder.panHandlers}
      >
        <View style={buttonStyles.circle}>
          <FontAwesome name="comment" size={18} color="#fff" />
        </View>
      </Animated.View>

      <FeedbackSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// FeedbackSheet (internal)
// ---------------------------------------------------------------------------

function FeedbackSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");
  const [showThanks, setShowThanks] = useState(false);
  const pathname = usePathname();
  const { mutate, isPending, error, reset } = useSubmitFeedback();

  const handleSend = useCallback(() => {
    if (!message.trim()) return;

    mutate(
      {
        message: message.trim(),
        screenContext: pathname,
        appVersion: Constants.expoConfig?.version ?? undefined,
        platform: Platform.OS,
      },
      {
        onSuccess: () => {
          setMessage("");
          reset();
          setShowThanks(true);
          setTimeout(() => {
            setShowThanks(false);
            onClose();
          }, 1200);
        },
      }
    );
  }, [message, pathname, mutate, onClose, reset]);

  const handleClose = useCallback(() => {
    setMessage("");
    reset();
    setShowThanks(false);
    onClose();
  }, [onClose, reset]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={sheetStyles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <Pressable style={sheetStyles.overlay} onPress={handleClose}>
          <Pressable
            style={sheetStyles.sheet}
            onPress={() => Keyboard.dismiss()}
          >
          {showThanks ? (
            <View style={sheetStyles.thanksContainer}>
              <Text style={sheetStyles.thanksText}>Thanks!</Text>
            </View>
          ) : (
            <>
              <View style={sheetStyles.header}>
                <Text style={sheetStyles.title}>Send feedback</Text>
                <Pressable
                  onPress={handleClose}
                  hitSlop={12}
                  accessibilityLabel="Close"
                >
                  <FontAwesome
                    name="close"
                    size={20}
                    color={Colors.light.textSecondary}
                  />
                </Pressable>
              </View>

              <TextInput
                style={sheetStyles.input}
                placeholder="What's on your mind?"
                placeholderTextColor={Colors.light.textMuted}
                multiline
                numberOfLines={4}
                maxLength={2000}
                value={message}
                onChangeText={setMessage}
                autoFocus
                textAlignVertical="top"
              />

              {error ? (
                <Text style={sheetStyles.error}>
                  Couldn't send — try again?
                </Text>
              ) : null}

              <Pressable
                style={[
                  sheetStyles.sendButton,
                  (!message.trim() || isPending) &&
                    sheetStyles.sendButtonDisabled,
                ]}
                onPress={handleSend}
                disabled={!message.trim() || isPending}
              >
                <Text
                  style={[
                    sheetStyles.sendButtonText,
                    (!message.trim() || isPending) &&
                      sheetStyles.sendButtonTextDisabled,
                  ]}
                >
                  {isPending ? "Sending…" : "Send"}
                </Text>
              </Pressable>
            </>
          )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const buttonStyles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 900, // below bottom sheets (Modal is 1000+) but above content
  },
  circle: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
});

const sheetStyles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    minHeight: 240,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  input: {
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    borderRadius: Spacing.cardRadius,
    padding: Spacing.md,
    minHeight: 100,
    maxHeight: 200,
    marginBottom: Spacing.md,
  },
  error: {
    ...Typography.caption,
    color: Colors.light.danger,
    marginBottom: Spacing.sm,
  },
  sendButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: Colors.light.surfaceRaised,
  },
  sendButtonText: {
    ...Typography.bodyEmphasis,
    color: "#fff",
  },
  sendButtonTextDisabled: {
    color: Colors.light.textMuted,
  },
  thanksContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxxl,
  },
  thanksText: {
    ...Typography.title,
    color: Colors.light.success,
  },
});
