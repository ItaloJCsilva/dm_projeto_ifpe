import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Banner, Button, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { getApiErrorMessage } from '@/lib/api/errors';
import { useRegister } from '../hooks';
import {
  hasErrors,
  validateRegister,
  type FormErrors,
  type RegisterFormValues,
} from '../validation';

const INITIAL_VALUES: RegisterFormValues = {
  fullName: '',
  username: '',
  email: '',
  password: '',
};

export function RegisterForm() {
  const register = useRegister();
  const [values, setValues] = useState<RegisterFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors<RegisterFormValues>>({});

  const apiError = register.error ? getApiErrorMessage(register.error) : null;

  function updateField(field: keyof RegisterFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });

    if (register.error) {
      register.reset();
    }
  }

  function handleSubmit() {
    const nextErrors = validateRegister(values);
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      return;
    }

    register.mutate({
      username: values.username.trim(),
      email: values.email.trim(),
      password: values.password,
      fullName: values.fullName.trim() || undefined,
    });
  }

  return (
    <View style={styles.form}>
      {apiError ? <Banner message={apiError} tone="error" /> : null}

      <TextField
        label="Nome completo (opcional)"
        placeholder="ex.: Italo Silva"
        value={values.fullName}
        onChangeText={(text) => updateField('fullName', text)}
        error={errors.fullName}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={200}
        returnKeyType="next"
      />

      <TextField
        label="Username"
        placeholder="ex.: italo"
        value={values.username}
        onChangeText={(text) => updateField('username', text)}
        error={errors.username}
        hint="De 3 a 100 caracteres."
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        maxLength={100}
        returnKeyType="next"
      />

      <TextField
        label="E-mail"
        placeholder="ex.: italo@email.com"
        value={values.email}
        onChangeText={(text) => updateField('email', text)}
        error={errors.email}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        returnKeyType="next"
      />

      <TextField
        label="Senha"
        placeholder="Mínimo de 6 caracteres"
        value={values.password}
        onChangeText={(text) => updateField('password', text)}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />

      <Button
        title="Criar conta"
        onPress={handleSubmit}
        loading={register.isPending}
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
