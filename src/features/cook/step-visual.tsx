import { Platform, View } from 'react-native';
import { Image } from 'expo-image';
import { createElement } from 'react';
import { FoodImage } from '@/components/food-image';
import { Text } from '@/components/ui';
import type { CookStep } from '@/fixtures/cook-guides';
import { stepMedia } from '@/fixtures/step-media';
import { colors, radius, space } from '@/theme';

/** How a step is laid out: a clip (technique), a headline number (nothing to film), or the ingredients themselves. */
export const layoutOf = (step: CookStep, photo?: number) => step.media && stepMedia[step.media] ? 'media' : step.fact ? 'fact' : photo ? 'photo' : 'ingredients';

/** The step's facts as short tags: heat, time, and what done looks like. Each fact is only said here, not again in the sentence. */
export function stepTags(step: CookStep) {
  const tags: string[] = [];
  if (step.heat?.kind === 'stove') tags.push(`${step.heat.level[0].toUpperCase()}${step.heat.level.slice(1)} heat`);
  if (step.heat?.kind === 'oven') tags.push(`${step.heat.temp.split(' / ')[0]} oven`);
  if (step.timer) tags.push(`${step.timer} min`);
  if (step.done) tags.push(step.done);
  return tags;
}
export const Tag = ({ children }: { children: string }) => <View style={{ paddingHorizontal: space.sm, paddingVertical: space.xxs + 1, borderRadius: radius.pill, backgroundColor: colors.card }}>
  <Text role="label-small">{children}</Text></View>;

export function StepVisual({ step, ids, photo }: { step: CookStep; ids: string[]; photo?: number }) {
  const layout = layoutOf(step, photo);
  if (layout === 'fact') return <View accessible accessibilityLabel={`${step.title}: ${step.fact!.value}${step.fact!.sub ? `, ${step.fact!.sub}` : ''}`} style={{ backgroundColor: colors.subtle, borderRadius: radius.card, padding: space.lg, gap: space.xs }}>
    <Text role="label" muted style={{ letterSpacing: 1.5 }}>{step.title.toUpperCase()}</Text>
    <Text role="display" style={{ fontSize: 76, lineHeight: 80 }}>{step.fact!.value}</Text>
    {step.fact!.sub ? <Text muted>{step.fact!.sub}</Text> : null}
  </View>;
  if (layout === 'media') return <Clip id={step.media!} />;
  if (layout === 'photo') return <View accessible={false} style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: radius.card, backgroundColor: colors.subtle, overflow: 'hidden' }}>
    <Image source={photo} contentFit="cover" style={{ width: '100%', height: '100%' }} accessible={false} />
    <View style={{ position: 'absolute', top: space.sm, left: space.sm }}><Tag>{step.action.toUpperCase()}</Tag></View>
  </View>;
  return <View accessible={false} style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: radius.card, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ position: 'absolute', top: space.sm, left: space.sm }}><Tag>{step.action.toUpperCase()}</Tag></View>
    <View style={{ flexDirection: 'row', gap: space.md }}>{ids.slice(0, 3).map(id => <FoodImage key={id} foodId={id} size={ids.length > 2 ? 84 : 110} />)}</View>
  </View>;
}

/** A looping clip. Without a file yet, a labelled placeholder holds the space. */
function Clip({ id }: { id: string }) {
  const media = stepMedia[id];
  const frame = { width: '100%' as const, aspectRatio: 4 / 3.4, borderRadius: radius.card, backgroundColor: colors.subtle, overflow: 'hidden' as const, alignItems: 'center' as const, justifyContent: 'center' as const };
  if (media.src && Platform.OS === 'web') return <View style={frame} accessible accessibilityLabel={media.label}>
    {createElement('video', { src: media.src, autoPlay: true, loop: true, muted: true, playsInline: true, 'aria-label': media.label, style: { width: '100%', height: '100%', objectFit: 'cover' } })}</View>;
  return <View style={frame} accessible accessibilityLabel={`${media.label}. Video coming soon.`}>
    <View style={{ position: 'absolute', top: space.sm, left: space.sm }}><Tag>Clip coming soon</Tag></View>
    <Text role="body-strong" muted>{media.label}</Text>
  </View>;
}
