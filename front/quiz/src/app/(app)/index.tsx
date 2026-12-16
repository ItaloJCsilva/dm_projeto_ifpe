import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Logo,
  Screen,
} from '@/components/ui';
import { ContentMaxWidth, Radius, Spacing } from '@/constants/theme';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { useMe } from '@/features/auth/hooks';
import { useAuthStore } from '@/features/auth/store';
import { usePlayerSessionStore } from '@/features/rooms/player-session-store';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api/errors';
import { API_BASE_URL } from '@/lib/env';
import { getDisplayName, getRoleLabel } from '@/lib/format';

export default function HomeScreen() {
  const colors = useTheme();
  const user = useAuthStore((state) => state.user);
  const meQuery = useMe();
  const playerSession = usePlayerSessionStore((state) => state.session);
  const hydratePlayerSession = usePlayerSessionStore((state) => state.hydrate);

  useEffect(() => {
    void hydratePlayerSession();
  }, [hydratePlayerSession]);

  if (!user) {
    return null;
  }

  const displayName = getDisplayName(user);
  const firstName = displayName.split(' ')[0];
  const apiStatusLabel = meQuery.isError
    ? 'API indisponível'
    : meQuery.isFetching
      ? 'Verificando API...'
      : 'API conectada';

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Logo size={34} />
          <Pressable
            onPress={() => router.push('/profile')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Abrir perfil">
            <Avatar name={displayName} size={44} />
          </Pressable>
        </View>

        <View style={styles.greeting}>
          <AppText variant="caption" tone="primary">
            PAINEL DO JOGADOR
          </AppText>
          <AppText variant="display">Olá, {firstName}</AppText>
          <AppText tone="secondary">
            Crie seus quizzes, monte perguntas e explore desafios públicos da comunidade.
          </AppText>
        </View>

        {meQuery.isError ? (
          <Banner message={getApiErrorMessage(meQuery.error)} tone="error" />
        ) : null}

        <View style={styles.actions}>
          <Card>
            <View style={styles.liveHeader}>
              <View style={styles.liveText}>
                <Badge label="AO VIVO" tone="success" />
                <AppText variant="subtitle">Partida ao vivo</AppText>
                <AppText tone="secondary">
                  Entre com o PIN da sala para jogar ou abra as salas que você está
                  apresentando como host.
                </AppText>
              </View>
            </View>

            {playerSession ? (
              <View style={[styles.resumeBox, { borderColor: colors.border }]}>
                <View style={styles.resumeText}>
                  <AppText variant="caption" tone="muted">
                    PARTIDA SALVA NESTE APARELHO
                  </AppText>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {playerSession.displayName} • sala {playerSession.pin}
                  </AppText>
                </View>
                <Button
                  title="Retomar partida"
                  onPress={() =>
                    router.push({
                      pathname: '/play/[pin]',
                      params: { pin: playerSession.pin },
                    })
                  }
                  fullWidth
                />
              </View>
            ) : null}

            <Button
              title={playerSession ? 'Entrar em outra sala' : 'Entrar com PIN'}
              variant={playerSession ? 'secondary' : 'primary'}
              onPress={() => router.push('/join')}
              fullWidth
            />
            <Button
              title="Minhas salas (host)"
              variant="ghost"
              onPress={() => router.push('/rooms')}
              fullWidth
            />
          </Card>

          <Card>
            <View style={styles.actionHeader}>
              <View style={styles.actionText}>
                <AppText variant="subtitle">Meus quizzes</AppText>
                <AppText tone="secondary">
                  Crie quizzes, adicione perguntas, defina respostas corretas e reorganize
                  tudo para suas partidas.
                </AppText>
              </View>
            </View>
            <Button
              title="Abrir meus quizzes"
              onPress={() => router.push('/quizzes')}
              fullWidth
            />
          </Card>

          <Card>
            <View style={styles.actionHeader}>
              <View style={styles.actionText}>
                <AppText variant="subtitle">Explorar quizzes</AppText>
                <AppText tone="secondary">
                  Busque quizzes públicos por título ou descrição e conheça as perguntas
                  antes de jogar.
                </AppText>
              </View>
            </View>
            <Button
              title="Explorar quizzes públicos"
              variant="secondary"
              onPress={() => router.push('/explore')}
              fullWidth
            />
          </Card>
        </View>

        <Card>
          <View style={styles.accountHeader}>
            <View style={styles.accountHeaderText}>
              <AppText variant="subtitle">{displayName}</AppText>
              <AppText variant="caption" tone="secondary">
                @{user.username}
              </AppText>
            </View>
            <Badge label={getRoleLabel(user.role)} tone="primary" />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoBlock}>
            <AppText variant="caption" tone="muted">
              E-mail
            </AppText>
            <AppText variant="bodyStrong">{user.email}</AppText>
          </View>

          <View style={styles.infoBlock}>
            <AppText variant="caption" tone="muted">
              {apiStatusLabel}
            </AppText>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: meQuery.isError ? colors.danger : colors.success },
                ]}
              />
              <AppText variant="mono" tone="secondary" numberOfLines={1} style={styles.apiUrl}>
                {API_BASE_URL}
              </AppText>
            </View>
          </View>

          <Button
            title="Atualizar sessão"
            variant="secondary"
            onPress={() => {
              void meQuery.refetch();
            }}
            loading={meQuery.isFetching}
            fullWidth
          />
        </Card>

        <LogoutButton />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.xl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    gap: Spacing.xs,
  },
  actions: {
    gap: Spacing.md,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  actionText: {
    flex: 1,
    gap: Spacing.xs,
  },
  liveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  liveText: {
    flex: 1,
    gap: Spacing.xs,
  },
  resumeBox: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  resumeText: {
    gap: 2,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  accountHeaderText: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  infoBlock: {
    gap: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
  },
  apiUrl: {
    flex: 1,
  },
});
