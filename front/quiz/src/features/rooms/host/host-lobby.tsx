import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AppText, Badge, Button, Card } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { haptics } from '../haptics';
import type { RoomParticipant } from '../types';
import { getPlayerCountLabel } from '../format';
import { PinDisplay } from '../components/pin-display';
import { PlayerList } from '../components/player-list';

export interface HostLobbyProps {
  pin: string;
  quizTitle: string;
  hostUsername: string | null;
  totalQuestions: number;
  participantCount: number;
  players: RoomParticipant[];
  starting: boolean;
  onStart: () => void;
  onCancel: () => void;
}

export function HostLobby({
  pin,
  quizTitle,
  hostUsername,
  totalQuestions,
  participantCount,
  players,
  starting,
  onStart,
  onCancel,
}: HostLobbyProps) {
  const previousCount = useRef(participantCount);

  useEffect(() => {
    if (participantCount > previousCount.current) {
      haptics.select();
    }

    previousCount.current = participantCount;
  }, [participantCount]);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(320)} style={styles.heading}>
        <Badge label="LOBBY ABERTO" tone="success" />
        <AppText variant="display">Sala pronta!</AppText>
        <AppText tone="secondary">
          Compartilhe o PIN abaixo. A partida começa quando você quiser.
        </AppText>
      </Animated.View>

      <Card style={styles.pinCard}>
        <AppText variant="caption" tone="primary" style={styles.center}>
          PIN DA SALA
        </AppText>
        <PinDisplay pin={pin} />
        <AppText tone="secondary" style={styles.center}>
          Os jogadores entram pelo app com este código de 6 dígitos.
        </AppText>
      </Card>

      <View style={styles.statsRow}>
        <Animated.View entering={FadeInDown.delay(80).duration(280)} style={styles.statCard}>
          <Card style={styles.statContent}>
            <AppText variant="title">{totalQuestions}</AppText>
            <AppText variant="caption" tone="muted">
              {totalQuestions === 1 ? 'pergunta' : 'perguntas'}
            </AppText>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140).duration(280)} style={styles.statCard}>
          <Card style={styles.statContent}>
            <AppText variant="title">{participantCount}</AppText>
            <AppText variant="caption" tone="muted">
              {participantCount === 1 ? 'jogador' : 'jogadores'}
            </AppText>
          </Card>
        </Animated.View>
      </View>

      <Card>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderText}>
            <AppText variant="subtitle">Jogadores no lobby</AppText>
            <AppText variant="caption" tone="muted">
              {getPlayerCountLabel(participantCount)} • {quizTitle}
            </AppText>
          </View>
          {hostUsername ? <Badge label={`@${hostUsername}`} tone="primary" /> : null}
        </View>

        <PlayerList
          players={players}
          emptyMessage="Ainda não há jogadores. Peça para entrarem com o PIN acima."
        />

        {participantCount === 0 ? (
          <Animated.View entering={ZoomIn.duration(240)}>
            <AppText variant="caption" tone="muted" style={styles.center}>
              É necessário pelo menos 1 jogador para iniciar.
            </AppText>
          </Animated.View>
        ) : null}

        <Button
          title="Iniciar partida"
          size="lg"
          onPress={onStart}
          loading={starting}
          disabled={participantCount === 0}
          fullWidth
        />
      </Card>

      <Button title="Cancelar sala" variant="danger" onPress={onCancel} fullWidth />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  heading: {
    gap: Spacing.xs,
  },
  pinCard: {
    paddingVertical: Spacing.xl,
  },
  center: {
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
  },
  statContent: {
    alignItems: 'center',
    gap: 0,
    paddingVertical: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardHeaderText: {
    flex: 1,
    gap: 2,
  },
});
