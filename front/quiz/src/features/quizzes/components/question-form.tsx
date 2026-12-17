import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Banner,
  Button,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api/errors';
import { getOptionLetter } from '../format';
import { useSaveQuestion } from '../hooks';
import type { Question, QuestionPayload } from '../types';
import { sortOptions } from '../utils';
import {
  questionFormSchema,
  type QuestionFormValues,
} from '../validation';

const DEFAULT_MULTIPLE_CHOICE_OPTIONS = [
  { text: '' },
  { text: '' },
  { text: '' },
  { text: '' },
];

const DEFAULT_TRUE_FALSE_OPTIONS = [{ text: 'Verdadeiro' }, { text: 'Falso' }];

function buildDefaultValues(question?: Question): QuestionFormValues {
  if (!question) {
    return {
      text: '',
      type: 'MULTIPLE_CHOICE',
      timeLimitSeconds: '20',
      points: '1000',
      options: DEFAULT_MULTIPLE_CHOICE_OPTIONS,
      correctIndex: -1,
    };
  }

  const options = sortOptions(question.options);
  const correctIndex = options.findIndex((option) => option.correct === true);

  return {
    text: question.text,
    type: question.type,
    timeLimitSeconds: String(question.timeLimitSeconds),
    points: String(question.points),
    options: options.map((option) => ({ text: option.text })),
    correctIndex,
  };
}

export interface QuestionFormProps {
  quizId: number;
  question?: Question;
  onSaved?: () => void;
}

export function QuestionForm({ quizId, question, onSaved }: QuestionFormProps) {
  const colors = useTheme();
  const mutation = useSaveQuestion(quizId, question?.id ?? null);

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    clearErrors,
    formState: { errors, isSubmitted },
  } = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    mode: 'onTouched',
    defaultValues: buildDefaultValues(question),
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'options',
  });

  const questionType = useWatch({ control, name: 'type' }) ?? 'MULTIPLE_CHOICE';
  const correctIndex = useWatch({ control, name: 'correctIndex' }) ?? -1;
  const textValue = useWatch({ control, name: 'text' }) ?? '';
  const apiError = mutation.error ? getApiErrorMessage(mutation.error) : null;
  const optionsError = errors.options?.message;
  const correctError = errors.correctIndex?.message;

  function clearApiError() {
    if (mutation.isError) {
      mutation.reset();
    }
  }

  function handleTypeChange(nextType: QuestionFormValues['type']) {
    if (nextType === questionType) {
      return;
    }

    replace(
      nextType === 'TRUE_FALSE'
        ? DEFAULT_TRUE_FALSE_OPTIONS
        : DEFAULT_MULTIPLE_CHOICE_OPTIONS,
    );
    setValue('correctIndex', -1, { shouldValidate: isSubmitted });
    clearErrors(['options', 'correctIndex']);
    clearApiError();
  }

  function appendOption() {
    if (fields.length >= 6) {
      return;
    }

    append({ text: '' });
    clearApiError();
  }

  function removeOption(index: number) {
    if (fields.length <= 2) {
      return;
    }

    remove(index);

    const currentCorrect = getValues('correctIndex');

    if (currentCorrect === index) {
      setValue('correctIndex', -1, { shouldValidate: isSubmitted });
    } else if (currentCorrect > index) {
      setValue('correctIndex', currentCorrect - 1, { shouldValidate: isSubmitted });
    }

    clearApiError();
  }

  function selectCorrectOption(index: number) {
    setValue('correctIndex', index, { shouldValidate: true });
    clearApiError();
  }

  function onSubmit(values: QuestionFormValues) {
    const payload: QuestionPayload = {
      text: values.text.trim(),
      type: values.type,
      timeLimitSeconds: Number(values.timeLimitSeconds),
      points: Number(values.points),
      options: values.options.map((option, index) => ({
        text: option.text.trim(),
        correct: index === values.correctIndex,
      })),
    };

    mutation.mutate(payload, {
      onSuccess: () => {
        onSaved?.();
      },
    });
  }

  return (
    <View style={styles.form}>
      {apiError ? <Banner message={apiError} tone="error" /> : null}

      <Controller
        control={control}
        name="text"
        render={({ field, fieldState }) => (
          <TextField
            label="Enunciado"
            placeholder="ex.: Qual estrutura de dados segue o princípio FIFO?"
            value={field.value}
            onChangeText={(text) => {
              field.onChange(text);
              clearApiError();
            }}
            onBlur={() => field.onBlur()}
            error={fieldState.error?.message}
            hint={`${textValue.length}/500 caracteres`}
            multiline
            numberOfLines={3}
            maxLength={500}
          />
        )}
      />

      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <SegmentedControl
            label="Tipo de pergunta"
            value={field.value}
            onChange={(value) => {
              field.onChange(value);
              handleTypeChange(value);
            }}
            options={[
              { label: 'Múltipla escolha', value: 'MULTIPLE_CHOICE' },
              { label: 'Verdadeiro ou falso', value: 'TRUE_FALSE' },
            ]}
            hint={
              questionType === 'TRUE_FALSE'
                ? 'Duas alternativas fixas: Verdadeiro e Falso.'
                : 'De 2 a 6 alternativas, com exatamente uma correta.'
            }
            error={errors.type?.message}
            disabled={mutation.isPending}
          />
        )}
      />

      <View style={styles.inlineFields}>
        <View style={styles.inlineField}>
          <Controller
            control={control}
            name="timeLimitSeconds"
            render={({ field, fieldState }) => (
              <TextField
                label="Tempo limite (s)"
                placeholder="20"
                value={field.value}
                onChangeText={(text) => {
                  field.onChange(text.replace(/[^0-9]/g, ''));
                  clearApiError();
                }}
                onBlur={() => field.onBlur()}
                error={fieldState.error?.message}
                hint="De 5 a 120 segundos."
                keyboardType="number-pad"
                maxLength={3}
              />
            )}
          />
        </View>

        <View style={styles.inlineField}>
          <Controller
            control={control}
            name="points"
            render={({ field, fieldState }) => (
              <TextField
                label="Pontuação"
                placeholder="1000"
                value={field.value}
                onChangeText={(text) => {
                  field.onChange(text.replace(/[^0-9]/g, ''));
                  clearApiError();
                }}
                onBlur={() => field.onBlur()}
                error={fieldState.error?.message}
                hint="De 100 a 2000 pontos."
                keyboardType="number-pad"
                maxLength={4}
              />
            )}
          />
        </View>
      </View>

      <View style={styles.optionsSection}>
        <View style={styles.sectionHeader}>
          <AppText variant="subtitle">Alternativas</AppText>
          <AppText variant="caption" tone="secondary">
            Toque em “Correta” para definir a resposta certa. As alternativas não podem
            se repetir.
          </AppText>
        </View>

        {fields.map((field, index) => {
          const letter = getOptionLetter(index);
          const isCorrect = correctIndex === index;

          return (
            <View
              key={field.id}
              style={[
                styles.optionCard,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: isCorrect ? colors.success : colors.border,
                },
              ]}>
              <View style={styles.optionHeader}>
                <AppText variant="label" tone="secondary">
                  Alternativa {letter}
                </AppText>

                <View style={styles.optionHeaderActions}>
                  <Pressable
                    onPress={() => selectCorrectOption(index)}
                    accessibilityRole="radio"
                    accessibilityLabel={`Alternativa ${letter} como correta`}
                    accessibilityState={{ checked: isCorrect }}
                    hitSlop={6}
                    style={styles.correctToggle}>
                    <View
                      style={[
                        styles.radioOuter,
                        { borderColor: isCorrect ? colors.success : colors.border },
                      ]}>
                      {isCorrect ? (
                        <View
                          style={[styles.radioInner, { backgroundColor: colors.success }]}
                        />
                      ) : null}
                    </View>
                    <AppText
                      variant="caption"
                      tone={isCorrect ? 'success' : 'secondary'}>
                      Correta
                    </AppText>
                  </Pressable>

                  {questionType === 'MULTIPLE_CHOICE' && fields.length > 2 ? (
                    <Pressable
                      onPress={() => removeOption(index)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remover alternativa ${letter}`}
                      hitSlop={6}>
                      <AppText variant="caption" tone="danger">
                        Remover
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <Controller
                control={control}
                name={`options.${index}.text`}
                render={({ field: optionField, fieldState }) => (
                  <TextField
                    placeholder={`Texto da alternativa ${letter}`}
                    accessibilityLabel={`Texto da alternativa ${letter}`}
                    value={optionField.value}
                    onChangeText={(text) => {
                      optionField.onChange(text);
                      clearApiError();
                    }}
                    onBlur={() => optionField.onBlur()}
                    error={fieldState.error?.message}
                    maxLength={300}
                  />
                )}
              />
            </View>
          );
        })}

        {optionsError ? (
          <AppText variant="caption" tone="danger">
            {optionsError}
          </AppText>
        ) : null}

        {correctError ? (
          <AppText variant="caption" tone="danger">
            {correctError}
          </AppText>
        ) : null}

        {questionType === 'MULTIPLE_CHOICE' && fields.length < 6 ? (
          <Button
            title="Adicionar alternativa"
            variant="secondary"
            onPress={appendOption}
            disabled={mutation.isPending}
            fullWidth
          />
        ) : null}

        {questionType === 'MULTIPLE_CHOICE' && fields.length >= 6 ? (
          <AppText variant="caption" tone="muted">
            Limite de 6 alternativas atingido.
          </AppText>
        ) : null}
      </View>

      <Button
        title={question ? 'Salvar alterações' : 'Adicionar pergunta'}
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
  inlineFields: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  inlineField: {
    flex: 1,
  },
  optionsSection: {
    gap: Spacing.md,
  },
  sectionHeader: {
    gap: Spacing.xs,
  },
  optionCard: {
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  optionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  optionHeaderActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.md,
  },
  correctToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
});
