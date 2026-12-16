import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Banner, Button, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { getApiErrorMessage } from '@/lib/api/errors';
import { useLogin } from '../hooks';
import {
  hasErrors,
  validateLogin,
  type FormErrors,
  type LoginFormValues,
} from '../validation';

export function LoginForm() {
  const login = useLogin();
  const [values, setValues] = useState<LoginFormValues>({ usernameOrEmail: '', password: '' });
  const [errors, setErrors] = useState<FormErrors<LoginFormValues>>({});

  const apiError = login.error ? getApiErrorMessage(login.error) : null;

  function updateField(field: keyof LoginFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });

    if (login.error) {
      login.reset();
    }
  }

  function handleSubmit() {
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      return;
    }

    login.mutate({
      usernameOrEmail: values.usernameOrEmail.trim(),
      password: values.password,
    });
  }

  return (
    <View style={styles.form}>
      {apiError ? <Banner message={apiError} tone="error" /> : null}

      <TextField
        label="Username ou e-mail"
        placeholder="ex.: italo ou italo@email.com"
        value={values.usernameOrEmail}
        onChangeText={(text) => updateField('usernameOrEmail', text)}
        error={errors.usernameOrEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        keyboardType="email-address"
        returnKeyType="next"
      />

      <TextField
        label="Senha"
        placeholder="Digite sua senha"
        value={values.password}
        onChangeText={(text) => updateField('password', text)}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />

      <Button
        title="Entrar"
        onPress={handleSubmit}
        loading={login.isPending}
        size="lg"
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.lg,
  },
});
