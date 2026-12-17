import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export async function exportQuizReportCsv(quizId: number, csv: string): Promise<void> {
  const filename = `quizarena-quiz-${quizId}-report.csv`;

  if (Platform.OS === 'web') {
    if (typeof document === 'undefined') {
      throw new Error('O download de CSV não está disponível neste navegador.');
    }

    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    return;
  }

  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.create();
  await file.write(csv);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('O compartilhamento de arquivos não está disponível neste dispositivo.');
  }

  await Sharing.shareAsync(file.uri, {
    dialogTitle: 'Exportar relatório do quiz',
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
  });
}
