import { z } from 'zod';

export const quizFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'O título deve ter entre 3 e 150 caracteres.')
    .max(150, 'O título deve ter entre 3 e 150 caracteres.'),
  description: z
    .string()
    .trim()
    .max(1000, 'A descrição deve ter no máximo 1000 caracteres.'),
  visibility: z.enum(['PUBLIC', 'PRIVATE']),
});

export type QuizFormValues = z.infer<typeof quizFormSchema>;

const optionFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Informe o texto da alternativa.')
    .max(300, 'A alternativa deve ter no máximo 300 caracteres.'),
});

export const questionFormSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, 'Informe o enunciado da pergunta.')
      .max(500, 'O enunciado deve ter no máximo 500 caracteres.'),
    type: z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE']),
    timeLimitSeconds: z
      .string()
      .trim()
      .min(1, 'Informe o tempo limite.')
      .regex(/^\d+$/, 'Use apenas números inteiros.')
      .refine((value) => {
        const seconds = Number(value);
        return seconds >= 5 && seconds <= 120;
      }, 'O tempo deve ficar entre 5 e 120 segundos.'),
    points: z
      .string()
      .trim()
      .min(1, 'Informe a pontuação.')
      .regex(/^\d+$/, 'Use apenas números inteiros.')
      .refine((value) => {
        const points = Number(value);
        return points >= 100 && points <= 2000;
      }, 'A pontuação deve ficar entre 100 e 2000.'),
    options: z
      .array(optionFormSchema)
      .min(2, 'A pergunta deve ter entre 2 e 6 alternativas.')
      .max(6, 'A pergunta deve ter entre 2 e 6 alternativas.'),
    correctIndex: z.number(),
  })
  .superRefine((values, ctx) => {
    if (values.type === 'TRUE_FALSE' && values.options.length !== 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Perguntas de verdadeiro ou falso devem ter exatamente 2 alternativas.',
      });
    }

    if (values.correctIndex < 0 || values.correctIndex >= values.options.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['correctIndex'],
        message: 'Marque uma alternativa como correta.',
      });
    }

    const seen = new Map<string, number>();

    values.options.forEach((option, index) => {
      const normalized = option.text.trim().toLowerCase();

      if (!normalized) {
        return;
      }

      const previousIndex = seen.get(normalized);

      if (previousIndex !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'text'],
          message: 'As alternativas não podem ter textos iguais.',
        });
      } else {
        seen.set(normalized, index);
      }
    });
  });

export type QuestionFormValues = z.infer<typeof questionFormSchema>;
