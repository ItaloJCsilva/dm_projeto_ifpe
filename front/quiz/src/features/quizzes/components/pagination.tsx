import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';

export interface PaginationProps {
  page: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  loading?: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function Pagination({
  page,
  totalPages,
  first,
  last,
  loading = false,
  onPrevious,
  onNext,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.buttons}>
        <Button
          title="Anterior"
          variant="secondary"
          onPress={onPrevious}
          disabled={first || loading}
          style={styles.button}
        />
        <Button
          title="Próxima"
          variant="secondary"
          onPress={onNext}
          disabled={last || loading}
          style={styles.button}
        />
      </View>
      <AppText variant="caption" tone="muted" style={styles.pageLabel}>
        Página {page + 1} de {totalPages}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  button: {
    flex: 1,
  },
  pageLabel: {
    textAlign: 'center',
  },
});
