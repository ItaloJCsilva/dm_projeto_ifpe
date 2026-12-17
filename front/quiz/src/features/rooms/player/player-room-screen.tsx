import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Button, Card, ConfirmDialog, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { ErrorState, LoadingState } from '@/features/quizzes/components/state-views';
import { ConnectionBanner } from '../components/connection-banner';
import { ErrorNotice } from '../components/error-notice';
import { LiveHeader } from '../components/live-header';
import { RoomCancelled } from '../components/room-cancelled';
import { getPlayerCountLabel } from '../format';
import { haptics } from '../haptics';
import { useRoomConnection } from '../live/use-room-connection';
import { useLiveRoomStore } from '../live/store';
import { usePlayerSessionStore } from '../player-session-store';
import type { PlayerSession } from '../types';
import { PlayerFinished } from './player-finished';
import { PlayerLobby } from './player-lobby';
import { PlayerQuestion } from './player-question';
import { PlayerResult } from './player-result';

export interface PlayerRoomRouteProps {
  pin: string;
}

function navigateToRoot(isAuthenticated: boolean) {
  const target = isAuthenticated ? '/' : '/login';

  if (router.canGoBack()) {
    router.dismissTo(target);
  } else {
    router.replace(target);
  }
}

export function PlayerRoomRoute({ pin }: PlayerRoomRouteProps) {
  const sessionStatus = usePlayerSessionStore((state) => state.status);
  const session = usePlayerSessionStore((state) => state.session);
  const hydrate = usePlayerSessionStore((state) => state.hydrate);
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated');

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (sessionStatus === 'loading') {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.page}>
          <LoadingState message="Carregando sua sessão..." />
        </View>
      </Screen>
    );
  }

  if (!session || session.pin !== pin) {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.page}>
          <Card style={styles.invalidCard}>
            <Badge label={`SALA ${pin}`} tone="primary" />
            <AppText variant="title" style={styles.center}>
              Você ainda não está nesta sala
            </AppText>
            <AppText tone="secondary" style={styles.center}>
              Entre com o PIN e um nome para participar da partida ao vivo.
            </AppText>

            <Button
              title="Entrar na sala"
              size="lg"
              onPress={() =>
                router.replace({
                  pathname: '/join',
                  params: { pin },
                })
              }
              fullWidth
            />

            {session ? (
              <Button
                title={`Continuar na sala ${session.pin}`}
                variant="secondary"
                onPress={() =>
                  router.replace({
                    pathname: '/play/[pin]',
                    params: { pin: session.pin },
                  })
                }
                fullWidth
              />
            ) : null}

            <Button
              title="Voltar"
              variant="ghost"
              onPress={() => navigateToRoot(isAuthenticated)}
              fullWidth
            />
          </Card>
        </View>
      </Screen>
    );
  }

  return <PlayerRoomScreen session={session} />;
}

function PlayerRoomScreen({ session }: { session: PlayerSession }) {
  const pin = session.pin;
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated');
  const clearSession = usePlayerSessionStore((state) => state.clear);
  const live = useLiveRoomStore();
  const { reconnect, sync, answer } = useRoomConnection({
    pin,
    role: 'player',
    token: session.playerToken,
  });

  const questionKey = useRef<number | null>(null);
  const resultKey = useRef<number | null>(null);
  const answerKey = useRef<string | null>(null);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);

  const isPlaying =
    live.status === 'QUESTION_ACTIVE' || live.status === 'QUESTION_RESULT';

  const progressLabel = isPlaying
    ? `Pergunta ${Math.max(1, live.currentQuestionIndex + 1)} de ${live.totalQuestions}`
    : live.status === 'LOBBY'
      ? getPlayerCountLabel(live.participantCount)
      : null;

  const yourParticipantId = live.yourParticipantId ?? session.participantId;

  useEffect(() => {
    if (live.status !== 'QUESTION_ACTIVE' || !live.question) {
      return;
    }

    if (questionKey.current === live.question.id) {
      return;
    }

    questionKey.current = live.question.id;
    haptics.tap();
  }, [live.status, live.question]);

  useEffect(() => {
    if (live.status !== 'QUESTION_RESULT' || !live.lastResult) {
      return;
    }

    if (resultKey.current === live.lastResult.questionId) {
      return;
    }

    resultKey.current = live.lastResult.questionId;
    const mine = live.lastResult.results.find(
      (entry) => entry.participantId === yourParticipantId,
    );

    if (mine?.correct) {
      haptics.success();
    } else {
      haptics.error();
    }
  }, [live.status, live.lastResult, yourParticipantId]);

  useEffect(() => {
    if (!live.yourAnswer) {
      return;
    }

    const key = `${live.yourAnswer.questionId}:${live.yourAnswer.selectedOptionId}`;

    if (answerKey.current === key) {
      return;
    }

    answerKey.current = key;
    haptics.select();
  }, [live.yourAnswer]);

  function handleExit() {
    if (router.canGoBack()) {
      router.back();
    } else {
      navigateToRoot(isAuthenticated);
    }
  }

  function handleHome() {
    void clearSession();
    navigateToRoot(isAuthenticated);
  }

  function handleJoinAnother() {
    void clearSession();

    if (router.canGoBack()) {
      router.dismissTo('/join');
    } else {
      router.replace('/join');
    }
  }

  function handleRejoin() {
    void clearSession();
    router.replace({ pathname: '/join', params: { pin } });
  }

  const connectionError =
    live.connection === 'disconnected'
      ? live.connectionError ?? 'Não foi possível conectar à sala.'
      : null;
  const hasSocketError = live.error !== null && live.error.code !== 'SOCKET_OFFLINE';

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.page}>
        <LiveHeader
          pin={pin}
          quizTitle={live.quizTitle}
          status={live.status}
          progressLabel={progressLabel}
          onExit={() => (isPlaying ? setShowLeaveDialog(true) : handleExit())}
        />

        <ConnectionBanner
          connection={live.connection}
          error={live.connectionError}
          onRetry={reconnect}
        />

        {hasSocketError && live.error ? (
          <ErrorNotice message={live.error.message} onDismiss={live.clearError} />
        ) : null}

        {live.status === null ? (
          connectionError ? (
            <View style={styles.stateStack}>
              <ErrorState message={connectionError} onRetry={reconnect} retryLabel="Reconectar" />
              <Button title="Entrar novamente" variant="secondary" onPress={handleRejoin} fullWidth />
              <Button title="Voltar" variant="ghost" onPress={handleExit} fullWidth />
            </View>
          ) : live.error ? (
            <View style={styles.stateStack}>
              <ErrorState
                message={live.error.message}
                onRetry={sync}
                retryLabel="Tentar novamente"
              />
              <Button title="Entrar novamente" variant="secondary" onPress={handleRejoin} fullWidth />
            </View>
          ) : (
            <LoadingState message="Conectando à partida..." />
          )
        ) : live.status === 'LOBBY' ? (
          <PlayerLobby
            displayName={session.displayName}
            guest={session.guest}
            participants={live.players}
            participantCount={live.participantCount}
            yourParticipantId={yourParticipantId}
          />
        ) : live.status === 'QUESTION_ACTIVE' ? (
          live.question ? (
            <PlayerQuestion
              question={live.question}
              endsAt={live.questionEndsAt}
              serverOffsetMs={live.serverOffsetMs}
              yourAnswer={live.yourAnswer}
              pendingOptionId={live.pendingOptionId}
              answeredCount={live.answeredCount}
              participantCount={live.participantCount}
              answerEnabled={live.connection === 'connected'}
              onAnswer={(optionId) => answer(optionId, live.question?.id ?? null)}
            />
          ) : (
            <LoadingState message="Carregando pergunta..." />
          )
        ) : live.status === 'QUESTION_RESULT' ? (
          live.question && live.lastResult ? (
            <PlayerResult
              question={live.question}
              result={live.lastResult}
              ranking={live.ranking}
              yourParticipantId={yourParticipantId}
              totalQuestions={live.totalQuestions}
            />
          ) : (
            <LoadingState message="Carregando resultado..." />
          )
        ) : live.status === 'FINISHED' ? (
          <PlayerFinished
            quizTitle={live.quizTitle ?? 'Quiz'}
            ranking={live.ranking}
            yourParticipantId={yourParticipantId}
            onHome={handleHome}
            onJoinAnother={handleJoinAnother}
          />
        ) : (
          <RoomCancelled
            title="Sala encerrada"
            message="O host encerrou esta sala. Você pode entrar em outra partida com um novo PIN."
            actionLabel="Entrar em outra sala"
            onAction={handleJoinAnother}
          />
        )}
      </View>

      <ConfirmDialog
        visible={showLeaveDialog}
        title="Sair da partida?"
        message="Você pode voltar depois pelo PIN enquanto a partida estiver em andamento. Seu token de jogador fica salvo neste aparelho."
        confirmLabel="Sair"
        destructive
        onCancel={() => setShowLeaveDialog(false)}
        onConfirm={() => {
          setShowLeaveDialog(false);
          handleExit();
        }}
      />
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
  stateStack: {
    gap: Spacing.md,
  },
  invalidCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.md,
  },
  center: {
    textAlign: 'center',
  },
});
