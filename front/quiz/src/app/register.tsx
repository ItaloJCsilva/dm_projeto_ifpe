import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { AuthLayout } from '@/features/auth/components/auth-layout';
import { RegisterForm } from '@/features/auth/components/register-form';

export default function RegisterScreen() {
  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Cadastre-se para montar quizzes e acompanhar sua pontuação."
      footer={
        <View style={styles.footerRow}>
          <AppText variant="caption" tone="secondary">
            Já tem conta?
          </AppText>
          <Link href="/login" asChild>
            <Pressable hitSlop={8} accessibilityRole="link">
              <AppText variant="label" tone="primary">
                Entrar
              </AppText>
            </Pressable>
          </Link>
        </View>
      }>
      <RegisterForm />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
