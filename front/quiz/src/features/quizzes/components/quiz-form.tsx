import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  Banner,
  Button,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { getApiErrorMessage } from '@/lib/api/errors';
import { useCreateQuiz, useUpdateQuiz } from '../hooks';
import type { QuizPayload } from '../types';
import { quizFormSchema, type QuizFormValues } from '../validation';

export interface QuizFormProps {
  mode: 'create' | 'edit';
  quizId?: number;
  initialValues?: Partial<QuizFormValues>;
}

export function QuizForm({ mode, quizId, initialValues }: QuizFormProps) {
  const createQuiz = useCreateQuiz();
  const updateQuiz = useUpdateQuiz(quizId ?? 0);
  const mutation = mode === 'create' ? createQuiz : updateQuiz;

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<QuizFormValues>({
    resolver: zodResolver(quizFormSchema),
    mode: 'onTouched',
    defaultValues: {
      title: initialValues?.title ?? '',
      description: initialValues?.description ?? '',
      visibility: initialValues?.visibility ?? 'PRIVATE',
    },
  });

  const description = useWatch({ control, name: 'description' }) ?? '';
  const visibility = useWatch({ control, name: 'visibility' }) ?? 'PRIVATE';
  const apiError = mutation.error ? getApiErrorMessage(mutation.error) : null;

  function clearApiError() {
    if (mutation.isError) {
      mutation.reset();
    }
  }

  function onSubmit(values: QuizFormValues) {
    const payload: QuizPayload = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      visibility: values.visibility,
    };

    mutation.mutate(payload, {
      onSuccess: (quiz) => {
        if (mode === 'create') {
          router.replace({
            pathname: '/quizzes/[id]/questions',
            params: { id: String(quiz.id), created: '1' },
          });
        } else {
          router.back();
        }
      },
    });
  }

  return (
    <View style={styles.form}>
      {apiError ? <Banner message={apiError} tone="error" /> : null}

      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            label="Título"
            placeholder="ex.: Fundamentos de Programação"
            value={field.value}
            onChangeText={(text) => {
              field.onChange(text);
              clearApiError();
            }}
            onBlur={() => field.onBlur()}
            error={fieldState.error?.message}
            maxLength={150}
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <TextField
            label="Descrição (opcional)"
            placeholder="Explique o tema e o público do quiz"
            value={field.value}
            onChangeText={(text) => {
              field.onChange(text);
              clearApiError();
            }}
            onBlur={() => field.onBlur()}
            error={fieldState.error?.message}
            hint={`${description.length}/1000 caracteres`}
            multiline
            numberOfLines={4}
            maxLength={1000}
          />
        )}
      />

      <Controller
        control={control}
        name="visibility"
        render={({ field }) => (
          <SegmentedControl
            label="Visibilidade"
            value={field.value}
            onChange={(value) => {
              field.onChange(value);
              clearApiError();
            }}
            options={[
              { label: 'Privado', value: 'PRIVATE' },
              { label: 'Público', value: 'PUBLIC' },
            ]}
            hint={
              visibility === 'PUBLIC'
                ? 'Qualquer usuário pode encontrar e visualizar este quiz.'
                : 'Somente você pode ver e editar este quiz.'
            }
            error={errors.visibility?.message}
            disabled={mutation.isPending}
          />
        )}
      />

      <Button
        title={mode === 'create' ? 'Criar quiz' : 'Salvar alterações'}
        onPress={() => {
          void handleSubmit(onSubmit)();
        }}
        loading={mutation.isPending}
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
