import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

function run(feedback: () => Promise<void>): void {
  if (Platform.OS === 'web') {
    return;
  }

  void feedback().catch(() => undefined);
}

export const haptics = {
  tap(): void {
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
  },

  select(): void {
    run(() => Haptics.selectionAsync());
  },

  success(): void {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },

  warning(): void {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
  },

  error(): void {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
  },
};
