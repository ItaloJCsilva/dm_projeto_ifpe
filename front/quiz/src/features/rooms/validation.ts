import { z } from 'zod';

export const joinRoomSchema = z.object({
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Informe o PIN de 6 dígitos da sala.'),
  displayName: z
    .string()
    .trim()
    .min(2, 'Use pelo menos 2 caracteres.')
    .max(30, 'Use no máximo 30 caracteres.'),
});

export type JoinRoomFormValues = z.infer<typeof joinRoomSchema>;
