import { View } from 'react-native';
import { Image } from 'expo-image';
import { AppScreen } from '@/components/app-screen';
import { Stack, Text } from '@/components/ui';
import { recipePlate } from '@/features/recipes/recipe-card';
import { findRecipe } from '@/fixtures/recipes';
import { colors, radius, space } from '@/theme';

/**
 * Cook step layouts, prototype. The photo/video here is a stand-in (the dish plate); the real ones would be short looping clips or stills.
 * One rule for all of them: each fact appears once. The visual carries it, the sentence adds only what the visual can't.
 */
const plate = recipePlate(findRecipe('honey-sriracha-chicken')!, 'hero');
const Tag = ({ children, on }: { children: string; on?: boolean }) => <View style={{ paddingHorizontal: space.sm, paddingVertical: space.xxs + 1, borderRadius: radius.pill, backgroundColor: on ? colors.brand : colors.card }}>
  <Text role="label-small" style={{ color: on ? colors.onBrand : colors.ink }}>{children}</Text></View>;
const Frame = ({ name, note, children }: { name: string; note: string; children: React.ReactNode }) => <Stack gap={space.sm}>
  <Stack gap={0}><Text role="body-strong">{name}</Text><Text role="small" muted>{note}</Text></Stack>
  <View style={{ borderRadius: radius.card, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>{children}</View>
</Stack>;
const Media = ({ ratio, children, pad = 0 }: { ratio: number; children?: React.ReactNode; pad?: number }) => <View style={{ width: '100%', aspectRatio: ratio, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center', padding: pad }}>
  <Image source={plate} contentFit="contain" style={{ width: '100%', height: '100%' }} accessible={false} />{children}</View>;
const Pad = ({ children }: { children: React.ReactNode }) => <Stack gap={space.sm} style={{ padding: space.lg }}>{children}</Stack>;

export function CookLab() {
  return <AppScreen title="Cook steps" subtitle="Three ways to show a step with a real photo or video. Stand-in image used." bodyGap={space.xl}>
    <Frame name="A · Photo header, fact underneath" note="For steps with a number (preheat, temperature, size). The photo is a real still of the thing; the number is the headline.">
      <Media ratio={16 / 10} pad={space.md}><View style={{ position: 'absolute', top: space.sm, left: space.sm }}><Tag>OVEN</Tag></View></Media>
      <Pad>
        <Text role="label" style={{ color: colors.brand }}>Step 1 of 7</Text>
        <Row2 big="425°F" small="220°C · middle rack" />
        <Text role="title">Heat the oven</Text>
        <Text muted>It takes about 15 minutes. Start the garlic while you wait.</Text>
      </Pad>
    </Frame>

    <Frame name="B · Number-first, no media" note="When there's nothing worth filming. The number fills the top; the dish sits small as a reminder of what you're making.">
      <View style={{ backgroundColor: colors.subtle, padding: space.lg, gap: space.xs }}>
        <Text role="label" muted style={{ letterSpacing: 1.5 }}>HEAT THE OVEN</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Text role="display" style={{ fontSize: 76, lineHeight: 80 }}>425°</Text>
          <Image source={plate} contentFit="contain" style={{ width: 84, height: 84 }} accessible={false} />
        </View>
        <Text muted>Fahrenheit · 220°C · middle rack</Text>
      </View>
      <Pad><Text>It takes about 15 minutes. Start the garlic while you wait.</Text></Pad>
    </Frame>

    <Frame name="C · Video step" note="For technique (sear, whisk, mince). Tall looping clip, no controls. Facts become tags under it instead of repeating in a paragraph.">
      <Media ratio={4 / 4.4} pad={space.xl}>
        <View style={{ position: 'absolute', top: space.sm, left: space.sm, right: space.sm, flexDirection: 'row', justifyContent: 'space-between' }}><Tag>Looping clip</Tag><Tag on>12 min</Tag></View>
      </Media>
      <Pad>
        <Text role="title">Sear the chicken</Text>
        <View style={{ flexDirection: 'row', gap: space.xs, flexWrap: 'wrap' }}><Tag>Medium heat</Tag><Tag>Turn now and then</Tag><Tag>165°F inside</Tag></View>
        <Text muted>Don’t crowd the pan. It’s ready when the middle is no longer pink.</Text>
      </Pad>
    </Frame>

    <Stack gap={space.xs}>
      <Text role="body-strong">What changes in the data</Text>
      <Text muted>Each step gets an optional photo or clip, one headline fact (like 425°F), a few short tags, and a sentence that only says what those don’t. That ends the same temperature showing three times.</Text>
    </Stack>
  </AppScreen>;
}
function Row2({ big, small }: { big: string; small: string }) {
  return <Stack gap={0}><Text role="display" style={{ fontSize: 56, lineHeight: 60 }}>{big}</Text><Text muted>{small}</Text></Stack>;
}
