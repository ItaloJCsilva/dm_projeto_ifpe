import { Alert } from 'react-native';

import { Button, type ButtonSize, type ButtonVariant } from '@/components/ui';
import { useLogout } from '../hooks';

export interface LogoutButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function LogoutButton({
  variant = 'danger',
  size = 'md',
  fullWidth = true,
}: LogoutButtonProps) {
  const logout = useLogout();

  function handlePress() {
    Alert.alert(
      'Sair da conta',
      'Você precisará entrar novamente para acessar seus quizzes.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: () => {
            void logout();
          },
        },
      ],
    );
  }

  return (
    <Button
      title="Sair da conta"
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      onPress={handlePress}
    />
  );
}
