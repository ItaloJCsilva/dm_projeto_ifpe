import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { AuthLayout } from '@/features/auth/components/auth-layout';
import { LoginForm } from '@/features/auth/components/login-form';

export default function LoginScreen() {
  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Entre para criar quizzes e disputar partidas em tempo real."
      footer={
        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <AppText variant="caption" tone="secondary">
              Ainda não tem conta?
            </AppText>
            <Link href="/register" asChild>
              <Pressable hitSlop={8} accessibilityRole="link">
                <AppText variant="label" tone="primary">
                  Criar conta
                </AppText>
              </Pressable>
            </Link>
          </View>

          <View style={[styles.footerRow, styles.guestRow]}>
            <AppText variant="caption" tone="secondary">
              Vai entrar em uma partida?
            </AppText>
            <Link href="/join" asChild>
              <Pressable hitSlop={8} accessibilityRole="link">
                <AppText variant="label" tone="primary">
                  Entrar com PIN
                </AppText>
              </Pressable>
            </Link>
          </View>
        </View>
      }>
      <LoginForm />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  footer: {
    gap: Spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  guestRow: {
    justifyContent: 'center',
  },
});
