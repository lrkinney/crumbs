import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Icon, Row, Stack, Text } from '@/components/ui';
import type { Recipe } from '@/models/domain';
import { colors, space, token } from '@/theme';
import { layout, recipeTileWidth } from '@/theme/layout';
import { money } from '@/services/planning';
import { warningText } from '@/components/budget-dock';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import { generatedPlates } from './recipe-plates.generated';

/** Onboarding collage only: it positions these original exports by hand. */
export const recipeImages = {
  chicken: require('../../../assets/crumbs/crumbs-food-image-recipe-honey-sriracha-chicken-100-806.png'),
  souvlaki: require('../../../assets/crumbs/crumbs-food-image-recipe-chicken-souvlaki-100-808.png'),
  ratatouille: require('../../../assets/crumbs/crumbs-food-image-recipe-tomato-lentil-ratatouille-100-810.png'),
  tofu: require('../../../assets/crumbs/crumbs-food-image-recipe-tofu-piccata-100-812.png'),
  toasts: require('../../../assets/crumbs/crumbs-food-image-recipe-additional-recipe-image-114-1096.png'),
};
// Square plates with one plate size/position and the soft shadow fully inside the image (scripts/normalize-plates.py).
// hero: detail, plan rows, cooking.  tile: Browse tiles and the Home meal card, where the plate fills more of the frame.
const plates = {
  hero: {
    chicken: require('../../../assets/crumbs/plates/hero/chicken.png'), souvlaki: require('../../../assets/crumbs/plates/hero/souvlaki.png'),
    ratatouille: require('../../../assets/crumbs/plates/hero/ratatouille.png'), tofu: require('../../../assets/crumbs/plates/hero/tofu.png'),
    toasts: require('../../../assets/crumbs/plates/hero/toasts.png'), placeholder: require('../../../assets/crumbs/plates/hero/placeholder.png'),
  },
  tile: {
    chicken: require('../../../assets/crumbs/plates/tile/chicken.png'), souvlaki: require('../../../assets/crumbs/plates/tile/souvlaki.png'),
    ratatouille: require('../../../assets/crumbs/plates/tile/ratatouille.png'), tofu: require('../../../assets/crumbs/plates/tile/tofu.png'),
    toasts: require('../../../assets/crumbs/plates/tile/toasts.png'), placeholder: require('../../../assets/crumbs/plates/tile/placeholder.png'),
  },
};
/** Round plate photos for decorative uses such as the onboarding orbit. The toasts photo is a rectangular tray, so it is left out until there is a round version. */
export const photoPlates = [plates.tile.chicken, plates.tile.souvlaki, plates.tile.ratatouille, plates.tile.tofu];
/** An empty plate, for a day with nothing planned. */
export function emptyPlate(kind: 'hero' | 'tile' = 'hero') {
  return plates[kind].placeholder;
}
export function recipePlate(recipe: Recipe, kind: 'hero' | 'tile' = 'hero') {
  return generatedPlates[kind][recipe.id] ?? plates[kind][recipe.image ?? 'placeholder'];
}
export function RecipeImage({ recipe, large, size, compact }: { recipe: Recipe; large?: boolean; size?: number; compact?: boolean }) {
  return <View style={{ alignItems: 'center', width: compact ? size : '100%' }}><Image source={recipePlate(recipe)} style={{ width: size ?? (large ? layout.heroPlate : layout.journeyPlate), aspectRatio: 1, maxWidth: '100%' }}
    contentFit="contain" accessibilityLabel={recipePresentation[recipe.id]?.title ?? recipe.title} /></View>;
}
/** Figma Recipe Card 112:1075: unboxed image, 12pt gap, label, compact facts. */
export function RecipeCard({ recipe, planned, overlap, width, adds, flag, sale, selection }: { recipe: Recipe; planned?: boolean; overlap?: number; width?: number; flag?: string; sale?: boolean; selection?: { picked: boolean; toggle: () => void }; adds?: { addMinor: number; leftMinor: number; servings: number } }) {
  const p = recipePresentation[recipe.id];
  return <Pressable accessibilityRole="button" accessibilityLabel={`View ${p?.title ?? recipe.title}`} testID={`recipe-tile-${recipe.id}`}
    accessibilityState={selection ? { checked: selection.picked } : undefined} onPress={() => selection ? selection.toggle() : router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } })} style={[styles.tile, width ? { width } : { flex: 1 }]}>
    <View style={styles.artwork}>
      <Image source={recipePlate(recipe, 'tile')} style={[styles.tileImage, planned && { opacity: token('component.media.opacity.planned') }]} contentFit="contain" accessible={false} />
      {planned ? <View style={styles.planned}><Text role="body-strong" muted>Already Planned</Text></View> : null}
      {selection ? <View style={[styles.pick, selection.picked && { backgroundColor: colors.brand, borderColor: colors.brand }]}>{selection.picked ? <Icon name="check" size={token('component.icon.size.small')} color={colors.onBrand} /> : null}</View> : null}
      {sale && !planned && !selection ? <View style={styles.sale}><Text role="caption" style={{ color: colors.onBrand }}>On sale</Text></View> : null}
      {overlap && !planned ? <Row style={styles.overlap}><Text role="caption" style={{ color: colors.onBrand }}>{overlap}</Text><Icon name="layers" size={token('component.icon.size.small')} color={colors.onBrand} /></Row> : null}
    </View>
    <Stack gap={0}><Text role="body-strong" muted>{p?.title ?? recipe.title}</Text>
      {flag ? <Text role="caption" style={{ color: warningText, fontFamily: 'MatterSemibold' }}>{flag}</Text> : null}
      <Row style={{ justifyContent: 'space-between', gap: space.xxs }}><Text role="caption" muted>{p?.tileCalories ?? '—'} kcal.</Text><Text role="caption" muted>{p?.priceMinor != null ? money(p.priceMinor) : '$—'}/serving</Text></Row>
      {adds && adds.addMinor > 0 ? <Text role="caption" muted={adds.leftMinor >= adds.addMinor} style={adds.leftMinor < adds.addMinor ? { color: warningText, fontFamily: 'MatterSemibold' } : undefined}>
        {`${money(adds.addMinor)} for ${adds.servings} ${adds.servings === 1 ? 'serving' : 'servings'}${adds.leftMinor < adds.addMinor ? ' · over budget' : ''}`}</Text> : null}
    </Stack>
  </Pressable>;
}
export function RecipeGrid({ recipes, plannedIds = [], overlapFor, addsFor, flagFor, saleFor, selected, onToggle }: { recipes: Recipe[]; plannedIds?: string[]; selected?: string[]; onToggle?: (recipe: Recipe) => void; saleFor?: (recipe: Recipe) => boolean; flagFor?: (recipe: Recipe) => string | undefined; overlapFor?: (recipe: Recipe) => number; addsFor?: (recipe: Recipe) => { addMinor: number; leftMinor: number; servings: number } }) {
  const viewport = useWindowDimensions();
  const [width, setWidth] = useState(recipeTileWidth(viewport.width) * 2 + layout.gridGap);
  const tileWidth = (width - layout.gridGap) / 2;
  return <View testID="recipe-grid" style={styles.grid} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    {recipes.map(recipe => <RecipeCard key={recipe.id} recipe={recipe} width={tileWidth} planned={plannedIds.includes(recipe.id)} overlap={overlapFor?.(recipe)} adds={addsFor?.(recipe)} flag={flagFor?.(recipe)} sale={saleFor?.(recipe)} selection={selected && onToggle ? { picked: selected.includes(recipe.id), toggle: () => onToggle(recipe) } : undefined} />)}
  </View>;
}
const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: layout.gridGap, rowGap: layout.gridGap, alignItems: 'flex-start' },
  tile: { gap: layout.tileGap }, artwork: { width: '100%', aspectRatio: 1 }, tileImage: { width: '100%', height: '100%' },
  planned: { position: 'absolute', inset: 0, justifyContent: 'center', alignItems: 'center' },
  pick: { position: 'absolute', top: space.xs, left: space.xs, width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  sale: { position: 'absolute', top: space.xs, left: space.xs, backgroundColor: colors.brand, borderRadius: token('semantic.radius.control'), paddingHorizontal: space.xs, paddingVertical: token('foundation.space.2') },
  overlap: { position: 'absolute', top: space.xs, right: space.xs, gap: space.xxs, backgroundColor: token('semantic.color.overlap.surface'), borderRadius: token('semantic.radius.control'), paddingHorizontal: space.xs, paddingVertical: token('foundation.space.2') },
});
