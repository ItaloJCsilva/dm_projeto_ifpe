import { StyleSheet, View } from 'react-native';

import { AppText, Card, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { QuizForm } from '@/features/quizzes/components/quiz-form';

export default function NewQuizScreen() {
  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.heading}>
          <AppText variant="subtitle">Informações do quiz</AppText>
          <AppText tone="secondary">
            Escolha um título, uma descrição e quem pode visualizar o quiz. As perguntas
            são adicionadas na próxima etapa.
          </AppText>
        </View>

        <Card style={styles.card}>
          <QuizForm mode="create" />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  heading: {
    gap: Spacing.xs,
  },
  card: {
    padding: Spacing.xl,
  },
});
