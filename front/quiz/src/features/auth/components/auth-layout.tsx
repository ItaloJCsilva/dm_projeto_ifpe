import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, Logo, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';

export interface AuthLayoutProps extends PropsWithChildren {
  title: string;
  subtitle: string;
  footer: ReactNode;
}

export function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Logo size={46} />
          <View style={styles.heading}>
            <AppText variant="display">{title}</AppText>
            <AppText tone="secondary">{subtitle}</AppText>
          </View>
        </View>

        <Card style={styles.card}>{children}</Card>

        <View style={styles.footer}>{footer}</View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xxl,
  },
  container: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.lg,
  },
  heading: {
    gap: Spacing.xs,
  },
  card: {
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  footer: {
    alignItems: 'center',
  },
});
