import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ConfirmDialog, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { ErrorState, LoadingState } from '@/features/quizzes/components/state-views';
import { ConnectionBanner } from '../components/connection-banner';
import { ErrorNotice } from '../components/error-notice';
import { LiveHeader } from '../components/live-header';
import { RoomCancelled } from '../components/room-cancelled';
import { getPlayerCountLabel } from '../format';
import { useRoomConnection, type HostAction } from '../live/use-room-connection';
import { useLiveRoomStore } from '../live/store';
import { HostFinished } from './host-finished';
import { HostLobby } from './host-lobby';
import { HostQuestion } from './host-question';
import { HostResult } from './host-result';

export interface HostRoomScreenProps {
  pin: string;
}

export function HostRoomScreen({ pin }: HostRoomScreenProps) {
  const token = useAuthStore((state) => state.accessToken);
  const live = useLiveRoomStore();
  const { reconnect, sync, hostAction } = useRoomConnection({
    pin,
    role: 'host',
    token,
  });

  const [pending, setPending] = useState<{ action: HostAction; signature: string } | null>(
    null,
  );
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const liveSignature = [
    live.status,
    live.currentQuestionIndex,
    live.errorSeq,
    live.finishedAt,
    live.cancelledAt,
  ].join('|');
  const pendingAction = pending?.signature === liveSignature ? pending.action : null;

  const isPlaying =
    live.status === 'QUESTION_ACTIVE' || live.status === 'QUESTION_RESULT';

  const progressLabel = isPlaying
    ? `Pergunta ${Math.max(1, live.currentQuestionIndex + 1)} de ${live.totalQuestions}`
    : live.status === 'LOBBY'
      ? getPlayerCountLabel(live.participantCount)
      : null;

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  function sendAction(action: HostAction) {
    const sent = hostAction(action);

    if (!sent) {
      return;
    }

    const signature = liveSignature;
    setPending({ action, signature });

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setPending((current) => (current?.signature === signature ? null : current));
    }, 4_000);
  }

  function handleExit() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  function handleHome() {
    if (router.canGoBack()) {
      router.dismissTo('/');
    } else {
      router.replace('/');
    }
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
          onExit={handleExit}
        />

        <ConnectionBanner
          connection={live.connection}
          error={live.connectionError}
          onRetry={reconnect}
        />

        {hasSocketError && live.error ? (
          <ErrorNotice
            message={live.error.message}
            onDismiss={() => useLiveRoomStore.getState().clearError()}
          />
        ) : null}

        {live.status === null ? (
          connectionError ? (
            <View style={styles.stateStack}>
              <ErrorState message={connectionError} onRetry={reconnect} retryLabel="Reconectar" />
              <Button title="Voltar" variant="secondary" onPress={handleExit} fullWidth />
            </View>
          ) : live.error ? (
            <View style={styles.stateStack}>
              <ErrorState
                message={live.error.message}
                onRetry={sync}
                retryLabel="Tentar novamente"
              />
              <Button title="Voltar" variant="secondary" onPress={handleExit} fullWidth />
            </View>
          ) : (
            <LoadingState message="Conectando à sala..." />
          )
        ) : live.status === 'LOBBY' ? (
          <HostLobby
            pin={pin}
            quizTitle={live.quizTitle ?? 'Quiz'}
            hostUsername={live.hostUsername}
            totalQuestions={live.totalQuestions}
            participantCount={live.participantCount}
            players={live.players}
            starting={pendingAction === 'start'}
            onStart={() => sendAction('start')}
            onCancel={() => setConfirmCancel(true)}
          />
        ) : live.status === 'QUESTION_ACTIVE' ? (
          live.question ? (
            <HostQuestion
              question={live.question}
              endsAt={live.questionEndsAt}
              serverOffsetMs={live.serverOffsetMs}
              answeredCount={live.answeredCount}
              participantCount={live.participantCount}
              endingQuestion={pendingAction === 'next'}
              onEndQuestion={() => sendAction('next')}
              onFinish={() => setConfirmFinish(true)}
            />
          ) : (
            <LoadingState message="Carregando pergunta..." />
          )
        ) : live.status === 'QUESTION_RESULT' ? (
          live.question && live.lastResult ? (
            <HostResult
              question={live.question}
              result={live.lastResult}
              ranking={live.ranking}
              totalQuestions={live.totalQuestions}
              advancing={pendingAction === 'next'}
              onNext={() => sendAction('next')}
              onFinish={() => setConfirmFinish(true)}
            />
          ) : (
            <LoadingState message="Carregando resultado..." />
          )
        ) : live.status === 'FINISHED' ? (
          <HostFinished
            quizTitle={live.quizTitle ?? 'Quiz'}
            ranking={live.ranking}
            totalQuestions={live.totalQuestions}
            onHome={handleHome}
            onHostAgain={() => router.replace('/quizzes')}
          />
        ) : (
          <RoomCancelled
            title="Sala cancelada"
            message="Esta sala foi encerrada. Crie uma nova sala para jogar novamente."
            actionLabel="Voltar ao início"
            onAction={handleHome}
          />
        )}
      </View>

      <ConfirmDialog
        visible={confirmFinish}
        title="Finalizar partida?"
        message="A partida será encerrada agora e o ranking final será calculado com os pontos atuais."
        confirmLabel="Finalizar"
        destructive
        loading={pendingAction === 'finish'}
        onCancel={() => setConfirmFinish(false)}
        onConfirm={() => {
          setConfirmFinish(false);
          sendAction('finish');
        }}
      />

      <ConfirmDialog
        visible={confirmCancel}
        title="Cancelar sala?"
        message="A sala será encerrada no lobby e os jogadores não poderão mais entrar. Não é possível desfazer."
        confirmLabel="Cancelar sala"
        cancelLabel="Manter sala"
        destructive
        loading={pendingAction === 'cancel'}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => {
          setConfirmCancel(false);
          sendAction('cancel');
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
});
