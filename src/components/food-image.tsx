import { Image } from 'expo-image';
import { View } from 'react-native';
import { colors, token } from '@/theme';
import { layout } from '@/theme/layout';
import { Icon, Text } from '@/components/ui';
import { generatedIngredientImages } from './ingredient-images.generated';

const images: Record<string, number> = {
  ...generatedIngredientImages,
  chicken: require('../../assets/crumbs/crumbs-ingredient-image-chicken-breast-194-2195.png'),
  sriracha: require('../../assets/crumbs/crumbs-ingredient-image-sriracha-195-2196.png'),
  honey: require('../../assets/crumbs/crumbs-ingredient-image-honey-195-2197.png'),
  'olive-oil': require('../../assets/crumbs/crumbs-ingredient-image-olive-oil-195-2198.png'),
  'coconut-aminos': require('../../assets/crumbs/crumbs-ingredient-image-coconut-aminos-195-2199.png'),
  'lime-juice': require('../../assets/crumbs/crumbs-ingredient-image-lime-juice-195-2200.png'),
  garlic: require('../../assets/crumbs/crumbs-ingredient-image-garlic-195-2201.png'),
};
export const hasFoodImage = (foodId: string) => !!images[foodId];
export function FoodImage({ foodId, size = layout.ingredientPhoto }: { foodId: string; size?: number }) {
  if (!images[foodId]) return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Icon name="vegetarianFood32" size={Math.min(32, size / 2)} color={colors.muted} /></View>;
  return <Image source={images[foodId]} style={{ width: size, height: size }} contentFit="contain" accessible={false} />;
}
export function FoodChevron() {
  // Native borders keep this navigation cue visible without an SVG image decoder.
  return <View testID="pantry-chevron" accessible={false} pointerEvents="none" style={{
    width: token('foundation.space.40'), height: token('foundation.space.40'), padding: token('foundation.space.8'),
    flexShrink: 0, alignItems: 'center', justifyContent: 'center',
  }}>
    <View style={{ width: token('component.icon.size.large'), height: token('component.icon.size.large'), alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: token('foundation.space.10'), height: token('foundation.space.10'),
        borderTopWidth: token('foundation.border.2'), borderRightWidth: token('foundation.border.2'),
        borderColor: colors.muted, transform: [{ rotate: '45deg' }],
      }} />
    </View>
  </View>;
}

/** An ingredient photo with the overlap badge in its corner when the ingredient is also in other planned recipes. */
export function IngredientPhoto({ foodId, overlap, size }: { foodId: string; overlap?: number; size?: number }) {
  return <View>
    <FoodImage foodId={foodId} size={size} />
    {overlap ? <View accessible accessibilityLabel={`Also in ${overlap} other planned ${overlap === 1 ? 'recipe' : 'recipes'}`}
      style={{ position: 'absolute', top: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: token('semantic.color.overlap.surface'), borderRadius: token('semantic.radius.control'), paddingHorizontal: token('foundation.space.6'), paddingVertical: token('foundation.space.2') }}>
      {overlap > 1 ? <Text role="caption" style={{ color: colors.onBrand }}>{overlap}</Text> : null}
      <Icon name="layers" size={token('component.icon.size.small')} color={colors.onBrand} />
    </View> : null}
  </View>;
}
