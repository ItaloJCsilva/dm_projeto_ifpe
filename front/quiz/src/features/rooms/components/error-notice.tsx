import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Banner } from '@/components/ui';
import { Spacing } from '@/constants/theme';

export interface ErrorNoticeProps {
  message: string;
  onDismiss: () => void;
}

export function ErrorNotice({ message, onDismiss }: ErrorNoticeProps) {
  return (
    <View style={styles.container}>
      <Banner message={message} tone="error" />
      <Pressable
        onPress={onDismiss}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Dispensar erro"
        style={styles.dismiss}>
        <AppText variant="caption" tone="primary">
          Dispensar
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
    alignItems: 'flex-end',
  },
  dismiss: {
    paddingHorizontal: Spacing.sm,
  },
});
