import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText, Button, Card } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface RoomCancelledProps {
  title?: string;
  message: string;
  actionLabel?: string;
  onAction: () => void;
}

export function RoomCancelled({
  title = 'Sala encerrada',
  message,
  actionLabel = 'Voltar ao início',
  onAction,
}: RoomCancelledProps) {
  const colors = useTheme();

  return (
    <Animated.View entering={FadeInDown.duration(320)}>
      <Card style={styles.card}>
        <View style={[styles.icon, { backgroundColor: colors.dangerSoft }]}>
          <AppText variant="title" style={{ color: colors.danger }}>
            ×
          </AppText>
        </View>

        <AppText variant="title" style={styles.center}>
          {title}
        </AppText>
        <AppText tone="secondary" style={styles.center}>
          {message}
        </AppText>

        <Button title={actionLabel} onPress={onAction} size="lg" fullWidth />
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  icon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  center: {
    textAlign: 'center',
  },
});
