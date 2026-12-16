import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText, Badge, Card } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { getPlayerCountLabel } from '../format';
import { haptics } from '../haptics';
import type { RoomParticipant } from '../types';
import { PlayerList } from '../components/player-list';
import { WaitingIndicator } from '../components/waiting-indicator';

export interface PlayerLobbyProps {
  displayName: string;
  guest: boolean;
  participants: RoomParticipant[];
  participantCount: number;
  yourParticipantId: number | null;
}

export function PlayerLobby({
  displayName,
  guest,
  participants,
  participantCount,
  yourParticipantId,
}: PlayerLobbyProps) {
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
        <Badge label="VOCÊ ESTÁ DENTRO" tone="success" />
        <AppText variant="display">Prepare-se!</AppText>
        <AppText tone="secondary">
          Fique de olho na tela. A partida começa assim que o host iniciar.
        </AppText>
      </Animated.View>

      <Card style={styles.identityCard}>
        <View style={styles.identityHeader}>
          <View style={styles.identityText}>
            <AppText variant="caption" tone="muted">
              JOGANDO COMO
            </AppText>
            <AppText variant="title" numberOfLines={2}>
              {displayName}
            </AppText>
          </View>
          <Badge label={guest ? 'Convidado' : 'Conta'} tone={guest ? 'neutral' : 'primary'} />
        </View>
        <AppText variant="caption" tone="muted">
          {getPlayerCountLabel(participantCount)} na sala.
        </AppText>
      </Card>

      <Card>
        <View style={styles.cardHeader}>
          <AppText variant="subtitle">Jogadores na sala</AppText>
          <Badge label={`${participantCount}`} tone="neutral" />
        </View>

        <PlayerList
          players={participants}
          yourParticipantId={yourParticipantId}
          emptyMessage="Aguardando outros jogadores entrarem."
        />
      </Card>

      <Card>
        <WaitingIndicator message="Aguardando o host iniciar a partida..." />
      </Card>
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
  identityCard: {
    gap: Spacing.sm,
  },
  identityHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
});
