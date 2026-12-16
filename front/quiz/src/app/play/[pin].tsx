import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { ErrorState } from '@/features/quizzes/components/state-views';
import { parseRoomPin } from '@/features/rooms/format';
import { PlayerRoomRoute } from '@/features/rooms/player/player-room-screen';

export default function PlayRoomScreen() {
  const params = useLocalSearchParams<{ pin: string }>();
  const pin = parseRoomPin(params.pin);

  if (!pin) {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.page}>
          <ErrorState
            message="PIN inválido. O código da sala tem 6 dígitos."
            onRetry={() => router.replace('/join')}
            retryLabel="Informar PIN"
          />
          <Button
            title="Voltar ao início"
            variant="secondary"
            onPress={() => router.replace('/')}
            fullWidth
          />
        </View>
      </Screen>
    );
  }

  return <PlayerRoomRoute pin={pin} />;
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  page: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.md,
  },
});
