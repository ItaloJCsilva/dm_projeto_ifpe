import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Banner, Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Carregando...' }: LoadingStateProps) {
  const colors = useTheme();

  return (
    <Card style={styles.loadingCard}>
      <ActivityIndicator color={colors.primary} size="small" />
      <AppText tone="secondary" style={styles.loadingText}>
        {message}
      </AppText>
    </Card>
  );
}

export interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
  retryLabel?: string;
}

export function ErrorState({
  message,
  onRetry,
  retrying = false,
  retryLabel = 'Tentar novamente',
}: ErrorStateProps) {
  return (
    <View style={styles.stack}>
      <Banner message={message} tone="error" />
      {onRetry ? (
        <Button title={retryLabel} variant="secondary" onPress={onRetry} loading={retrying} />
      ) : null}
    </View>
  );
}

export interface EmptyStateProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <Card style={styles.emptyCard}>
      <AppText variant="subtitle" style={styles.centerText}>
        {title}
      </AppText>
      <AppText tone="secondary" style={styles.centerText}>
        {message}
      </AppText>

      {actionLabel && onAction ? (
        <View style={styles.emptyActions}>
          <Button title={actionLabel} onPress={onAction} fullWidth />
          {secondaryActionLabel && onSecondaryAction ? (
            <Button
              title={secondaryActionLabel}
              variant="ghost"
              onPress={onSecondaryAction}
              fullWidth
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    flex: 1,
  },
  stack: {
    gap: Spacing.md,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  centerText: {
    textAlign: 'center',
  },
  emptyActions: {
    alignSelf: 'stretch',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
});
