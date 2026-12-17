import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Banner,
  Button,
  Card,
  Screen,
  type BadgeTone,
} from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/quizzes/components/state-views';
import { useMyRooms } from '@/features/rooms/hooks';
import {
  formatPin,
  getRoomStatusLabel,
  isRoomActive,
} from '@/features/rooms/format';
import type { Room, RoomStatus } from '@/features/rooms/types';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';

function getStatusTone(status: RoomStatus): BadgeTone {
  switch (status) {
    case 'LOBBY':
      return 'success';
    case 'QUESTION_ACTIVE':
    case 'QUESTION_RESULT':
      return 'accent';
    case 'FINISHED':
      return 'primary';
    default:
      return 'neutral';
  }
}

function RoomCard({ room }: { room: Room }) {
  const colors = useTheme();
  const active = isRoomActive(room.status);

  return (
    <Card>
      <View style={styles.cardHeader}>
        <View style={styles.badgeRow}>
          <Badge label={getRoomStatusLabel(room.status)} tone={getStatusTone(room.status)} />
          <Badge label={`PIN ${formatPin(room.pin)}`} tone="neutral" />
        </View>
        {room.status === 'LOBBY' ? (
          <View style={styles.liveDotRow}>
            <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
            <AppText variant="caption" tone="success">
              AO VIVO
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.cardText}>
        <AppText variant="subtitle" numberOfLines={2}>
          {room.quizTitle}
        </AppText>
        <AppText variant="caption" tone="muted">
          {room.totalQuestions === 1 ? '1 pergunta' : `${room.totalQuestions} perguntas`} •{' '}
          {room.participantCount === 1
            ? '1 jogador'
            : `${room.participantCount} jogadores`}{' '}
          • criada em {formatDate(room.createdAt)}
        </AppText>
      </View>

      <Button
        title={active ? 'Abrir sala ao vivo' : 'Ver sala'}
        variant={active ? 'primary' : 'secondary'}
        onPress={() =>
          router.push({
            pathname: '/host/[pin]',
            params: { pin: room.pin },
          })
        }
        fullWidth
      />
    </Card>
  );
}

export default function MyRoomsScreen() {
  const query = useMyRooms();
  const refetch = query.refetch;

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.page}>
        <View style={styles.heading}>
          <AppText variant="display">Minhas salas</AppText>
          <AppText tone="secondary">
            Abra uma sala que você está apresentando para retomar o lobby ou acompanhar o
            ranking final. Salas em andamento continuam válidas mesmo se você fechar o app.
          </AppText>
          <Button
            title="Criar sala com um quiz"
            variant="secondary"
            onPress={() => router.push('/quizzes')}
            fullWidth
          />
        </View>

        {query.isError ? (
          <ErrorState
            message={getApiErrorMessage(query.error)}
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isFetching}
          />
        ) : null}

        {query.isLoading ? <LoadingState message="Carregando suas salas..." /> : null}

        {query.data ? (
          query.data.length === 0 ? (
            <EmptyState
              title="Nenhuma sala criada"
              message="Abra uma sala a partir de um dos seus quizzes para receber jogadores com um PIN."
              actionLabel="Ir para meus quizzes"
              onAction={() => router.push('/quizzes')}
            />
          ) : (
            <View style={styles.list}>
              {query.isFetching ? (
                <Banner message="Atualizando salas..." tone="info" />
              ) : null}

              {query.data.map((room) => (
                <RoomCard key={room.pin} room={room} />
              ))}
            </View>
          )
        ) : null}
      </View>
    </Screen>
  );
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
    gap: Spacing.lg,
  },
  heading: {
    gap: Spacing.md,
  },
  list: {
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  badgeRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  cardText: {
    gap: Spacing.xs,
  },
});
