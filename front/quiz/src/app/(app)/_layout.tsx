import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

export default function AppLayout() {
  const colors = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        headerBackTitle: 'Voltar',
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: 'Perfil' }} />
      <Stack.Screen name="quizzes/index" options={{ title: 'Meus quizzes' }} />
      <Stack.Screen name="quizzes/new" options={{ title: 'Novo quiz' }} />
      <Stack.Screen name="quizzes/[id]/edit" options={{ title: 'Editar quiz' }} />
      <Stack.Screen name="quizzes/[id]/report" options={{ title: 'Relatório do quiz' }} />
      <Stack.Screen
        name="quizzes/[id]/questions/index"
        options={{ title: 'Perguntas do quiz' }}
      />
      <Stack.Screen
        name="quizzes/[id]/questions/new"
        options={{ title: 'Nova pergunta' }}
      />
      <Stack.Screen
        name="quizzes/[id]/questions/[questionId]"
        options={{ title: 'Editar pergunta' }}
      />
      <Stack.Screen name="explore/index" options={{ title: 'Explorar quizzes' }} />
      <Stack.Screen name="explore/[id]" options={{ title: 'Detalhes do quiz' }} />
      <Stack.Screen name="rooms/index" options={{ title: 'Minhas salas' }} />
      <Stack.Screen name="host/[pin]" options={{ headerShown: false }} />
    </Stack>
  );
}
