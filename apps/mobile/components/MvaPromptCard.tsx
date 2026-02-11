/**
 * MvaPromptCard — gentle, dismissable prompt for gently inactive activities.
 *
 * Offers a "Quick Touch" MVA action and an optional note expansion.
 * Dismissed prompts collapse to a standard ActivityCard.
 * All interactions are optional — no forced flows.
 *
 * MVA touchpoints are recorded with source: "mva".
 */

import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import type { Activity } from "@tldr/domain";
import Colors from "@/constants/Colors";
import { formatLastTouched } from "@/lib/activity-helpers";

interface MvaPromptCardProps {
  activity: Activity;
  onQuickTouch: (activityId: string, note: string | undefined) => void;
  onDismiss: (activityId: string) => void;
  isMutating?: boolean;
}

export function MvaPromptCard({
  activity,
  onQuickTouch,
  onDismiss,
  isMutating,
}: MvaPromptCardProps) {
  const router = useRouter();
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState("");

  const handleQuickTouch = () => {
    onQuickTouch(activity.id, undefined);
  };

  const handleTouchWithNote = () => {
    const trimmed = note.trim();
    onQuickTouch(activity.id, trimmed || undefined);
    setNote("");
    setShowNote(false);
  };

  return (
    <View style={styles.card} dataSet={{ component: "MvaPromptCard", activity: activity.name }}>
      {/* Activity info — tappable to navigate to detail */}
      <Pressable
        style={styles.infoRow}
        onPress={() => router.push(`/activity/${activity.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`View ${activity.name}`}
      >
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {activity.name}
          </Text>
          {activity.category ? (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{activity.category}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.lastTouched}>
          {activity.lastTouchedAt ? formatLastTouched(activity.lastTouchedAt) : "New"}
        </Text>
      </Pressable>

      {/* MVA prompt — gentle suggestion */}
      <View style={styles.promptRow}>
        <Text style={styles.promptText}>
          Ready to reconnect?
        </Text>
        <View style={styles.actionRow}>
          <Pressable
            style={[styles.touchBtn, isMutating && styles.btnDisabled]}
            onPress={handleQuickTouch}
            disabled={isMutating}
          >
            <Text style={styles.touchBtnText}>Quick Touch</Text>
          </Pressable>
          <Pressable
            style={[styles.noteToggle, isMutating && styles.btnDisabled]}
            onPress={() => setShowNote((prev) => !prev)}
            disabled={isMutating}
          >
            <Text style={styles.noteToggleText}>
              {showNote ? "Cancel" : "+ Note"}
            </Text>
          </Pressable>
          <Pressable
            style={styles.dismissBtn}
            onPress={() => onDismiss(activity.id)}
          >
            <Text style={styles.dismissText}>Dismiss</Text>
          </Pressable>
        </View>
      </View>

      {/* Expanded note input */}
      {showNote ? (
        <View style={styles.noteRow}>
          <TextInput
            style={styles.noteInput}
            placeholder="What did you do?"
            placeholderTextColor={Colors.light.textMuted}
            value={note}
            onChangeText={setNote}
            onSubmitEditing={handleTouchWithNote}
            returnKeyType="done"
            editable={!isMutating}
          />
          <Pressable
            style={[styles.logBtn, isMutating && styles.btnDisabled]}
            onPress={handleTouchWithNote}
            disabled={isMutating}
          >
            <Text style={styles.logBtnText}>Log</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.light.tint + "40", // subtle tint border
  },
  infoRow: {
    marginBottom: 10,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  categoryText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  lastTouched: {
    fontSize: 13,
    color: Colors.light.textMuted,
  },
  promptRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: 10,
  },
  promptText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  touchBtn: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  touchBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  noteToggle: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.light.surface,
  },
  noteToggleText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  dismissBtn: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  dismissText: {
    fontSize: 13,
    color: Colors.light.textMuted,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  noteInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  logBtn: {
    marginLeft: 8,
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
