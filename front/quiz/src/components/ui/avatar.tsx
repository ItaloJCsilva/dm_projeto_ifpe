import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { getInitials } from '@/lib/format';
import { AppText } from './app-text';

export interface AvatarProps {
  name: string;
  size?: number;
}

export function Avatar({ name, size = 44 }: AvatarProps) {
  const colors = useTheme();

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: colors.primarySoft,
        },
      ]}>
      <AppText
        variant="label"
        tone="primary"
        style={{ fontSize: size * 0.36, lineHeight: size * 0.46 }}>
        {getInitials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
