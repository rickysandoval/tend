/**
 * Type augmentation for React Native Web's `dataSet` prop.
 *
 * `dataSet` maps object keys to `data-*` attributes in the web DOM,
 * making components identifiable via browser DevTools / Inspect Element.
 *
 * Example:
 *   <View dataSet={{ component: 'ThisWeekCard' }} />
 *   → <div data-component="ThisWeekCard" ... />
 *
 * No-op on native (iOS/Android) — the prop is silently ignored.
 */
import "react-native";

declare module "react-native" {
  interface ViewProps {
    dataSet?: Record<string, string | number | boolean | undefined>;
  }

  interface TextProps {
    dataSet?: Record<string, string | number | boolean | undefined>;
  }

  interface PressableProps {
    dataSet?: Record<string, string | number | boolean | undefined>;
  }
}
