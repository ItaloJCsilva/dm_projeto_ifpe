import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Banner,
  Button,
  Card,
  ConfirmDialog,
  Logo,
  Screen,
  TextField,
} from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { useTheme } from '@/hooks/use-theme';
import { getDisplayName } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/api/errors';
import { useJoinRoom } from '../hooks';
import { normalizeDisplayName } from '../format';
import { usePlayerSessionStore } from '../player-session-store';
import type { PlayerSession } from '../types';
import { joinRoomSchema, type JoinRoomFormValues } from '../validation';

export function JoinRoomScreen() {
  const params = useLocalSearchParams<{ pin?: string }>();
  const user = useAuthStore((state) => state.user);
  const authStatus = useAuthStore((state) => state.status);
  const isAuthenticated = authStatus === 'authenticated';
  const session = usePlayerSessionStore((state) => state.session);
  const sessionStatus = usePlayerSessionStore((state) => state.status);
  const hydrateSession = usePlayerSessionStore((state) => state.hydrate);
  const saveSession = usePlayerSessionStore((state) => state.save);
  const clearSession = usePlayerSessionStore((state) => state.clear);
  const joinRoom = useJoinRoom();
  const colors = useTheme();
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const initialPin = Array.isArray(params.pin) ? params.pin[0] : params.pin;
  const defaultDisplayName = user ? getDisplayName(user) : '';

  const { control, handleSubmit, setValue } = useForm<JoinRoomFormValues>({
    resolver: zodResolver(joinRoomSchema),
    mode: 'onTouched',
    defaultValues: {
      pin: initialPin && /^\d{6}$/.test(initialPin) ? initialPin : '',
      displayName: defaultDisplayName,
    },
  });

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    if (!user) {
      return;
    }

    if (defaultDisplayName.length > 0) {
      setValue('displayName', defaultDisplayName);
    }
  }, [defaultDisplayName, setValue, user]);

  const apiError = joinRoom.error ? getApiErrorMessage(joinRoom.error) : null;

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(isAuthenticated ? '/' : '/login');
    }
  }

  function onSubmit(values: JoinRoomFormValues) {
    const pin = values.pin.trim();

    joinRoom.mutate(
      {
        pin,
        displayName: normalizeDisplayName(values.displayName),
      },
      {
        onSuccess: async (response) => {
          const nextSession: PlayerSession = {
            pin: response.pin,
            participantId: response.participantId,
            displayName: response.displayName,
            guest: response.guest,
            playerToken: response.playerToken,
            expiresAt: Date.now() + response.expiresIn,
          };

          await saveSession(nextSession);
          router.replace({
            pathname: '/play/[pin]',
            params: { pin: response.pin },
          });
        },
      },
    );
  }

  function openSession(nextPin: string) {
    router.replace({
      pathname: '/play/[pin]',
      params: { pin: nextPin },
    });
  }

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.page}>
        <View style={styles.topBar}>
          <Pressable
            onPress={handleBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Voltar">
            <AppText variant="label" tone="primary">
              ‹ Voltar
            </AppText>
          </Pressable>
          <Logo size={30} />
        </View>

        <View style={styles.heading}>
          <Badge label="PARTIDA AO VIVO" tone="success" />
          <AppText variant="display">Entrar na partida</AppText>
          <AppText tone="secondary">
            Informe o PIN mostrado na tela do host e escolha como quer aparecer no ranking.
          </AppText>
        </View>

        {sessionStatus === 'ready' && session ? (
          <Card style={{ borderColor: colors.success }}>
            <View style={styles.sessionHeader}>
              <View style={styles.sessionText}>
                <AppText variant="caption" tone="muted">
                  PARTIDA EM ANDAMENTO
                </AppText>
                <AppText variant="subtitle">Sala {session.pin}</AppText>
                <AppText variant="caption" tone="secondary">
                  {session.displayName} • {session.guest ? 'Convidado' : 'Conta'}
                </AppText>
              </View>
              <Badge label="Retomar" tone="success" />
            </View>

            <Button
              title="Continuar partida"
              onPress={() => openSession(session.pin)}
              size="lg"
              fullWidth
            />
            <Button
              title="Esquecer esta partida"
              variant="ghost"
              onPress={() => setConfirmDiscard(true)}
              fullWidth
            />
          </Card>
        ) : null}

        <Card style={styles.formCard}>
          <AppText variant="subtitle">Seus dados</AppText>

          {isAuthenticated && user ? (
            <AppText variant="caption" tone="muted">
              Você entrará com a conta @{user.username}. O progresso ficará vinculado a ela.
            </AppText>
          ) : (
            <AppText variant="caption" tone="muted">
              Você entrará como convidado. Não é necessário criar conta para jogar.
            </AppText>
          )}

          {apiError ? <Banner message={apiError} tone="error" /> : null}

          <Controller
            control={control}
            name="pin"
            render={({ field, fieldState }) => (
              <TextField
                label="PIN da sala"
                placeholder="000000"
                value={field.value}
                onChangeText={(text) => {
                  field.onChange(text.replace(/\D/g, '').slice(0, 6));
                  if (joinRoom.isError) {
                    joinRoom.reset();
                  }
                }}
                onBlur={() => field.onBlur()}
                error={fieldState.error?.message}
                hint="O PIN tem 6 dígitos."
                keyboardType="number-pad"
                maxLength={6}
                returnKeyType="next"
              />
            )}
          />

          <Controller
            control={control}
            name="displayName"
            render={({ field, fieldState }) => (
              <TextField
                label="Nome no ranking"
                placeholder="ex.: Maria"
                value={field.value}
                onChangeText={(text) => {
                  field.onChange(text);
                  if (joinRoom.isError) {
                    joinRoom.reset();
                  }
                }}
                onBlur={() => field.onBlur()}
                error={fieldState.error?.message}
                hint="Entre 2 e 30 caracteres. O nome deve ser único na sala."
                autoCapitalize="words"
                maxLength={30}
                returnKeyType="go"
                onSubmitEditing={() => {
                  void handleSubmit(onSubmit)();
                }}
              />
            )}
          />

          <Button
            title="Entrar na sala"
            onPress={() => {
              void handleSubmit(onSubmit)();
            }}
            loading={joinRoom.isPending}
            size="lg"
            fullWidth
          />
        </Card>

        <AppText variant="caption" tone="muted" style={styles.footer}>
          Dica: no host, o PIN aparece na tela do lobby. Quem já entrou pode retomar a partida
          mesmo depois de fechar o app.
        </AppText>
      </View>

      <ConfirmDialog
        visible={confirmDiscard}
        title="Esquecer partida"
        message="O token de jogador salvo será removido deste aparelho. Para voltar depois, será preciso entrar de novo com o PIN."
        confirmLabel="Esquecer"
        destructive
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          void clearSession();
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  heading: {
    gap: Spacing.xs,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  sessionText: {
    flex: 1,
    gap: 2,
  },
  formCard: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  footer: {
    textAlign: 'center',
  },
});
