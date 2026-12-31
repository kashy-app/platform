import { CATEGORY_LABELS, ITEM_CATEGORY } from '@kashy/shared';
import { StyleSheet, Text } from 'react-native';

import { theme } from '../../../core/theme/theme';
import { PlaceholderScreen } from '../../../shared/components/PlaceholderScreen';

export function CurrentListScreen() {
  return (
    <PlaceholderScreen title="Lista actual" description="Aquí verás tu lista de compra por categoría.">
      {Object.values(ITEM_CATEGORY).map((category) => (
        <Text key={category} style={styles.category}>
          {CATEGORY_LABELS[category]}
        </Text>
      ))}
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  category: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
});
