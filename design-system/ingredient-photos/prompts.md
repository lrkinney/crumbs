# Ingredient photo prompts

130 photos to make (12 more ingredients reuse one of these, and 7 already exist). 22 batches of up to 6.

## How to use

1. Open one Gemini chat. Upload `style-reference.png` (your 7 existing photos on magenta, in this folder), paste the **Style prompt**, and send both together. Tell it: "Match the attached photos exactly (dish shape, lighting, camera angle, how full the dish is) and remember this for every image I ask for."
2. For each batch, paste the batch block. Gemini makes one image: a grid of dishes.
3. Download the image (full size) and save it as `batch-<number>.png`.
4. Run `node scripts/ingredient-photos.mjs sheet batch-<number>.png --batch <number>`. It finds each dish, cuts out the background, names the photos in order and writes a contact sheet to check.
5. Redo any that look wrong: ask Gemini for just that one, save it as `<foodId>.png` in a folder, and run `node scripts/ingredient-photos.mjs import <folder>`.

## Style prompt

```
Match the attached reference photos exactly: the same round white dish, top-down camera, soft light, colour and level of detail. Only the ingredient changes.
Top-down (overhead) product photo of one ingredient in a plain round white ceramic dish, centred, square 1:1 image.
The dish and its contents fill about 85% of the frame. Soft, even daylight, natural colours, realistic food photography, shallow detail like a cookbook.
Background: a flat, solid, pure magenta (#FF00FF) with no shadow, no gradient, no texture and no props. Nothing else in the picture. No text, no logo, no hands.
```

## Batch 1

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. apple cider vinegar, a glossy pool in a small round white dish
2. asparagus, fresh and loose, in a round white bowl
3. baby corn, fresh and loose, in a round white bowl
4. basa fillet, raw, on a round white plate
5. basil, fresh and loose, in a round white bowl
6. beansprouts, a small portion in a round white bowl
```

In order: `apple-cider-vinegar`, `asparagus`, `baby-corn`, `basa-fillet`, `basil`, `beansprouts`

## Batch 2

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. bell pepper, whole, arranged on a round white plate
2. birds eye chilli, whole, arranged on a round white plate
3. black olives, a small portion in a round white bowl
4. black pepper, a small portion in a round white bowl
5. black sesame seeds, a small portion in a round white bowl
6. bread, on a round white plate
```

In order: `bell-pepper`, `birds-eye-chilli`, `black-olives`, `black-pepper`, `black-sesame-seeds`, `bread`

## Batch 3

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. broccoli, fresh and loose, in a round white bowl
2. brown rice, a small portion in a round white bowl
3. brown sugar, a small portion in a round white bowl
4. butter, a small portion in a round white dish
5. canned cherry tomatoes, a small portion in a round white bowl
6. capers, a small portion in a round white bowl
```

In order: `broccoli`, `brown-rice-dried`, `brown-sugar`, `butter`, `canned-cherry-tomatoes`, `capers`

## Batch 4

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. carrot, whole, arranged on a round white plate
2. cauliflower, fresh and loose, in a round white bowl
3. cherry tomatoes, fresh and loose, in a round white bowl
4. chicken thigh, raw, on a round white plate
5. chilli sauce, a glossy pool in a small round white dish
6. chives, fresh and loose, in a round white bowl
```

In order: `carrot`, `cauliflower`, `cherry-tomatoes`, `chicken-thigh-boneless`, `chilli-sauce`, `chives`

## Batch 5

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. chorizo, raw, on a round white plate
2. coconut milk, a glossy pool in a small round white dish
3. cooked beetroot, a small portion in a round white bowl
4. cooked black beans, a small portion in a round white bowl
5. cooked chickpeas, a small portion in a round white bowl
6. coriander, fresh and loose, in a round white bowl
```

In order: `chorizo`, `coconut-milk`, `cooked-beetroot`, `cooked-black-beans-drained`, `cooked-chickpeas-drained`, `coriander`

## Batch 6

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. couscous, a small portion in a round white bowl
2. creme fraiche, a small portion in a round white dish
3. crispy chilli oil, a glossy pool in a small round white dish
4. cucumber, whole, arranged on a round white plate
5. cumin seeds, a small portion in a round white bowl
6. dashi stock, a glossy pool in a small round white dish
```

In order: `couscous-dried`, `creme-fraiche`, `crispy-chilli-oil`, `cucumber`, `cumin-seeds`, `dashi-stock`

## Batch 7

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. dijon mustard, a glossy pool in a small round white dish
2. dill, fresh and loose, in a round white bowl
3. oregano, a small portion in a round white bowl
4. thyme, a small portion in a round white bowl
5. edamame in a small round white bowl
6. egg noodles, a small portion in a round white bowl
```

In order: `dijon-mustard`, `dill`, `dried-oregano`, `dried-thyme`, `edamame-shelled`, `egg-noodles-dried`

## Batch 8

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. egg noodles, a small portion in a round white bowl
2. eggplant, whole, arranged on a round white plate
3. eggs, raw, on a round white plate
4. fajita seasoning, a small portion in a round white bowl
5. feta, a small portion in a round white dish
6. firm tofu, raw, on a round white plate
```

In order: `egg-noodles-ready-cooked`, `eggplant`, `eggs`, `fajita-seasoning`, `feta`, `tofu`

## Batch 9

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. fish sauce, a glossy pool in a small round white dish
2. flaked almonds, a small portion in a round white bowl
3. frozen peas in a small round white bowl
4. garlic herb cream cheese, a small portion in a round white dish
5. ginger, fresh and loose, in a round white bowl
6. gnocchi, a small portion in a round white bowl
```

In order: `fish-sauce`, `flaked-almonds`, `frozen-peas`, `garlic-herb-cream-cheese`, `ginger`, `gnocchi`

## Batch 10

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. greek yogurt, a small portion in a round white dish
2. green beans, fresh and loose, in a round white bowl
3. halloumi, a small portion in a round white dish
4. kiwi, whole, arranged on a round white plate
5. leeks, fresh and loose, in a round white bowl
6. lemon, whole, arranged on a round white plate
```

In order: `yogurt`, `green-beans`, `halloumi`, `kiwi`, `leeks`, `lemon`

## Batch 11

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. lentils, a small portion in a round white bowl
2. lime, a small portion in a round white bowl
3. makrut lime leaves, a small portion in a round white bowl
4. mexican rice, a small portion in a round white bowl
5. mint, fresh and loose, in a round white bowl
6. mirin, a glossy pool in a small round white dish
```

In order: `lentils`, `lime`, `makrut-lime-leaves`, `mexican-rice-ready-cooked`, `mint`, `mirin`

## Batch 12

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. onion, whole, arranged on a round white plate
2. orange, whole, arranged on a round white plate
3. oyster sauce, a glossy pool in a small round white dish
4. pak choi, fresh and loose, in a round white bowl
5. panang curry paste, a small portion in a round white bowl
6. paprika, a small portion in a round white bowl
```

In order: `onion`, `orange`, `oyster-sauce`, `pak-choi`, `panang-curry-paste`, `paprika`

## Batch 13

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. parmesan, a small portion in a round white dish
2. parsley, fresh and loose, in a round white bowl
3. pecorino, a small portion in a round white dish
4. penne, a small portion in a round white bowl
5. pickled chilli peppers, a small portion in a round white bowl
6. pine nuts, a small portion in a round white bowl
```

In order: `parmesan`, `parsley`, `pecorino`, `penne-dried`, `pickled-chilli-peppers`, `pine-nuts`

## Batch 14

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. pita bread, on a round white plate
2. plain flour, a small portion in a round white bowl
3. pomegranate seeds, a small portion in a round white bowl
4. potatoes, fresh and loose, in a round white bowl
5. prawns, raw, on a round white plate
6. prepared chargrilled vegetables, a small portion in a round white bowl
```

In order: `pita`, `plain-flour`, `pomegranate-seeds`, `potatoes`, `prawns-raw-peeled`, `prepared-chargrilled-vegetables`

## Batch 15

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. pumpkin seeds, a small portion in a round white bowl
2. radishes, fresh and loose, in a round white bowl
3. red cabbage, fresh and loose, in a round white bowl
4. red chilli, whole, arranged on a round white plate
5. red onion, fresh and loose, in a round white bowl
6. red wine vinegar, a glossy pool in a small round white dish
```

In order: `pumpkin-seeds`, `radishes`, `red-cabbage`, `red-chilli`, `red-onion`, `red-wine-vinegar`

## Batch 16

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. rice, a small portion in a round white bowl
2. rice noodles, a small portion in a round white bowl
3. rice vermicelli, a small portion in a round white bowl
4. rice vinegar, a glossy pool in a small round white dish
5. roasted peanuts, a small portion in a round white bowl
6. roasted red peppers, a small portion in a round white bowl
```

In order: `rice`, `rice-noodles-ready-cooked`, `rice-vermicelli-dried`, `rice-vinegar`, `roasted-peanuts`, `roasted-red-peppers`

## Batch 17

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. rocket, fresh and loose, in a round white bowl
2. sake, a glossy pool in a small round white dish
3. salmon fillet, raw, on a round white plate
4. sesame oil, a glossy pool in a small round white dish
5. sesame seeds, a small portion in a round white bowl
6. sichuan peppercorns, a small portion in a round white bowl
```

In order: `rocket`, `sake`, `salmon-fillet`, `sesame-oil`, `sesame-seeds`, `sichuan-peppercorns`

## Batch 18

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. sirloin steak, raw, on a round white plate
2. smoked paprika, a small portion in a round white bowl
3. snow peas, fresh and loose, in a round white bowl
4. soba noodles, a small portion in a round white bowl
5. soy sauce, a glossy pool in a small round white dish
6. spaghetti, a small portion in a round white bowl
```

In order: `sirloin-steak`, `smoked-paprika`, `snow-peas`, `soba-noodles-dried`, `soy-sauce`, `spaghetti-dried`

## Batch 19

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. spinach, fresh and loose, in a round white bowl
2. spring onions, fresh and loose, in a round white bowl
3. sugar, a small portion in a round white bowl
4. sundried tomatoes, a small portion in a round white bowl
5. sweet chilli sauce, a glossy pool in a small round white dish
6. tahini, a small portion in a round white bowl
```

In order: `spinach`, `spring-onions`, `sugar`, `sundried-tomatoes`, `sweet-chilli-sauce`, `tahini`

## Batch 20

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. thai basil, fresh and loose, in a round white bowl
2. togarashi, a small portion in a round white bowl
3. tomatoes, fresh and loose, in a round white bowl
4. udon noodles, a small portion in a round white bowl
5. vegetable bouillon powder, a small portion in a round white bowl
6. vegetable oil, a glossy pool in a small round white dish
```

In order: `thai-basil`, `togarashi`, `tomato`, `udon-noodles-ready-cooked`, `vegetable-bouillon-powder`, `vegetable-oil`

## Batch 21

```
Make ONE image: a grid of 6 dishes, 3 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. vegetable stock, a glossy pool in a small round white dish
2. vegetarian green pesto, a small portion in a round white bowl
3. vegetarian hard cheese, a small portion in a round white dish
4. vegetarian kimchi, a small portion in a round white bowl
5. vegetarian mozzarella, a small portion in a round white dish
6. vegetarian red pesto, a small portion in a round white bowl
```

In order: `vegetable-stock`, `vegetarian-green-pesto`, `vegetarian-hard-cheese`, `vegetarian-kimchi`, `vegetarian-mozzarella`, `vegetarian-red-pesto`

## Batch 22

```
Make ONE image: a grid of 4 dishes, 2 per row, reading left to right then top to bottom. Same style for every dish.
Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.
1. wasabi, a glossy pool in a small round white dish
2. wholemeal tortillas, on a round white plate
3. wide rice noodles, a small portion in a round white bowl
4. zucchini, whole, arranged on a round white plate
```

In order: `wasabi`, `wholemeal-tortillas`, `wide-rice-noodles-dried`, `zucchini`
