import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { router } from 'expo-router';
import { AppScreen } from '@/components/app-screen';
import { FoodImage } from '@/components/food-image';
import { Button, Row, Stack, Text } from '@/components/ui';
import { recipes } from '@/fixtures/recipes';
import { useApp } from '@/state/app-state';
import { localDate, weekBounds } from '@/services/planning';
import { demoFlyer, salesActive } from '@/services/sales';
import { colors, radius, space, token } from '@/theme';

const longDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const SUPPORTED = ['image/jpeg', 'image/png', 'application/pdf'];

/**
 * This week's store sales. Adding a flyer is simulated: the file is checked (JPG, PNG or PDF) and a short "reading" pause stands in for scanning it,
 * then a demo flyer's sales are filled in. Nothing is read from the file yet.
 */
export function SalesScreen() {
  const { data, change, busy } = useApp();
  const today = localDate();
  const sales = salesActive(data.sales, today) ? data.sales : undefined;
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const readFlyer = () => {
    setMessage(''); setReading(true);
    timer.current = setTimeout(async () => {
      const ok = await change(d => ({ ...d, sales: demoFlyer(weekBounds(localDate()).end) }));
      setReading(false);
      if (!ok) setMessage('Couldn’t save the sales. Try again.');
    }, 1700);
  };
  const pickFile = () => {
    if (Platform.OS !== 'web') { readFlyer(); return; }
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/jpeg,image/png,application/pdf';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!SUPPORTED.includes(file.type)) { setMessage('That file type isn’t supported. Upload a JPG, PNG or PDF.'); return; }
      readFlyer();
    };
    input.click();
  };
  const recipeCount = (foodId: string) => recipes.filter(r => r.ingredients.some(i => i.foodId === foodId)).length;

  return <AppScreen title="Weekly sales" largeTitle navigation="plan" bodyGap={space.lg}
    footer={sales ? <Button label="Browse recipes" style={{ minHeight: token('component.button.height.default') }} onPress={() => router.push('/recipes')} /> : undefined}>
    {reading ? <View accessibilityLiveRegion="polite" style={{ gap: space.xs }}><Text role="section">Reading your flyer…</Text><Text muted>Finding the sales and matching them to your recipes.</Text></View>
      : sales ? <>
        <Stack gap={space.xxs}><Text role="section">{sales.store}</Text><Text muted>{sales.items.length} sales through {longDay.format(new Date(`${sales.validThrough}T12:00:00`))}</Text></Stack>
        <Stack gap={0}>{sales.items.map((item, i) => <Row key={item.foodId} style={{ gap: space.md, paddingVertical: space.xs, borderBottomWidth: i === sales.items.length - 1 ? 0 : token('semantic.border.default'), borderBottomColor: colors.border }}>
          <FoodImage foodId={item.foodId} size={48} />
          <Stack gap={0} style={{ flex: 1 }}><Text role="body-strong">{item.label}</Text><Text role="caption" muted>In {recipeCount(item.foodId)} {recipeCount(item.foodId) === 1 ? 'recipe' : 'recipes'}</Text></Stack>
          <View style={{ backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: space.xxs }}><Text role="label-small" style={{ color: colors.onBrand }}>{item.percentOff}% off</Text></View>
        </Row>)}</Stack>
        <Row style={{ gap: space.sm }}>
          <Button compact label="Replace flyer" variant="secondary" disabled={busy} onPress={pickFile} />
          <Button compact label="Remove" variant="ghost" disabled={busy} onPress={() => void change(d => { const { sales: _gone, ...rest } = d; return rest; })} />
        </Row>
      </> : <>
        <Stack gap={space.xs}><Text role="section">Add this week’s flyer</Text><Text muted>Upload your store’s flyer and recipes that use the sale items will show what they save.</Text></Stack>
        <Button label="Add flyer" busy={busy} onPress={pickFile} />
        <Text role="small" muted>JPG, PNG or PDF</Text>
      </>}
    {message ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{message}</Text> : null}
  </AppScreen>;
}
