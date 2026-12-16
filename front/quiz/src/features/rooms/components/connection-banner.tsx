import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ConnectionStatus } from '../live/store';

export interface ConnectionBannerProps {
  connection: ConnectionStatus;
  error: string | null;
  onRetry: () => void;
}

export function ConnectionBanner({ connection, error, onRetry }: ConnectionBannerProps) {
  const colors = useTheme();

  if (connection === 'connected' || connection === 'connecting' || connection === 'idle') {
    return null;
  }

  const disconnected = connection === 'disconnected';
  const background = disconnected ? colors.dangerSoft : colors.primarySoft;
  const border = disconnected ? colors.danger : colors.primary;
  const textColor = disconnected ? colors.danger : colors.primary;
  const message =
    error ??
    (disconnected
      ? 'Você foi desconectado da partida.'
      : 'A conexão caiu. Tentando reconectar automaticamente...');

  return (
    <View
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: background, borderColor: border }]}>
      <View style={styles.row}>
        {disconnected ? null : (
          <ActivityIndicator size="small" color={colors.primary} />
        )}
        <AppText variant="caption" style={[styles.message, { color: textColor }]}>
          {message}
        </AppText>
      </View>

      {disconnected ? (
        <Button
          title="Tentar novamente"
          variant="ghost"
          onPress={onRetry}
          style={styles.retryButton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
    padding: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  message: {
    flex: 1,
  },
  retryButton: {
    alignSelf: 'flex-start',
  },
});
