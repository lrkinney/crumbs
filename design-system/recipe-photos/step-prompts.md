# Cook step photo prompts

32 step photos for the 5 guided recipes, 8 sheets of 4 (2 × 2). "Mince the garlic" uses the video and "Heat the oven" uses a headline number, so neither is here.

## How to use

1. Open one Gemini chat, paste the **Style prompt** and send it. Add: "Remember this style for every image."
2. Paste Batch 1. Ask for the largest size and a 4:3 shape. When you like the result, **attach that sheet to every later request** as the style reference.
3. Save each as `step-batch-<number>.png`.
4. Run `node scripts/recipe-photos.mjs steps sheet step-batch-<number>.png --batch <number>`.

## Style prompt

```
Realistic cookbook food photography of one cooking step, landscape, shot from about 45° above, soft natural window light from the left, shallow depth of field.
Always the same kitchen: a light wooden cutting board, a warm off-white countertop, white ceramic bowls, a matte stainless steel pan. Warm, natural, slightly muted colours. Hands may appear (no face, no jewelry, plain short nails). No text, no logos, no packaging, no cutlery clutter.
Each photo is a full rectangle. Between the photos leave a wide, flat, solid pure magenta (#FF00FF) gutter so they never touch.
```

## Batch 1

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. a hand whisking a glossy red-orange honey-sriracha sauce in a small white bowl
2. hands snapping the woody ends off fresh asparagus spears on a wooden board, a few snapped ends beside
3. white rice cooking in a saucepan with the lid slightly tilted and steam rising
4. pieces of chicken breast browning in a skillet with oil, one being turned with tongs
```

In order: `honey-sriracha-chicken/sauce`, `honey-sriracha-chicken/asparagus`, `honey-sriracha-chicken/rice`, `honey-sriracha-chicken/chicken`

## Batch 2

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. bright green asparagus spears cooking in a skillet beside seared chicken pieces
2. sticky glossy red-orange honey-sriracha glaze bubbling over chicken pieces in a skillet
3. a white bowl of white rice topped with glazed chicken and asparagus
4. bite-size raw chicken pieces tossed with olive oil, lemon and dried oregano in a glass bowl, a hand mixing
```

In order: `honey-sriracha-chicken/greens`, `honey-sriracha-chicken/glaze`, `honey-sriracha-chicken/serve`, `chicken-souvlaki/marinate`

## Batch 3

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. golden roasted chicken pieces spaced out on a sheet pan, just out of the oven
2. diced cucumber, tomato and red onion in separate piles on a wooden board with a chef knife
3. creamy white yogurt sauce with a squeeze of lemon being stirred in a white bowl
4. a round pita warming in a dry pan, lightly puffed with toasted spots
```

In order: `chicken-souvlaki/roast`, `chicken-souvlaki/veg`, `chicken-souvlaki/sauce`, `chicken-souvlaki/pita`

## Batch 4

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. a pita filled with roasted chicken, diced vegetables, yogurt sauce and crumbled feta, held over a plate
2. chopped onion, eggplant, zucchini and bell pepper in colourful piles on a wooden board
3. brown-green lentils being rinsed in a metal sieve under running water
4. chopped onion softening in olive oil in a large pan
```

In order: `chicken-souvlaki/serve`, `tomato-lentil-ratatouille/chop`, `tomato-lentil-ratatouille/lentils`, `tomato-lentil-ratatouille/onion`

## Batch 5

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. colourful chopped vegetables (eggplant, zucchini, red pepper) sautéing in a large pan with a wooden spoon
2. tomato and lentil ratatouille gently simmering in a wide pan with thyme sprigs
3. torn basil leaves being scattered over a pan of finished ratatouille
4. a block of tofu wrapped in a clean kitchen towel with a heavy pan resting on top
```

In order: `tomato-lentil-ratatouille/veg`, `tomato-lentil-ratatouille/simmer`, `tomato-lentil-ratatouille/finish`, `tofu-piccata/press`

## Batch 6

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. slabs of pressed tofu and zucchini half-moons on a wooden board with a knife
2. spaghetti in a pot of boiling water with rising steam
3. golden-brown tofu slabs browning in a skillet
4. zucchini half-moons with golden edges sautéing in a skillet
```

In order: `tofu-piccata/cut`, `tofu-piccata/pasta`, `tofu-piccata/tofu`, `tofu-piccata/zucchini`

## Batch 7

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. a lemon-caper sauce bubbling in a skillet with capers and a lemon slice
2. spaghetti tossed in lemon-caper sauce with golden tofu and chopped parsley in a wide skillet
3. chopped tomato and chopped parsley in two small piles on a wooden board
4. creamy lemon yogurt in a white bowl with a squeezed lemon half beside it
```

In order: `tofu-piccata/sauce`, `tofu-piccata/finish`, `spiced-chicken-feta-toasts/chop`, `spiced-chicken-feta-toasts/yogurt`

## Batch 8

```
Make ONE image: 4 separate landscape photos in a 2 × 2 grid, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. thin chicken slices tossed with orange-red paprika and garlic in a white bowl
2. paprika-coated chicken strips cooking in a skillet
3. golden toasted slices of bread on a wooden board
4. toast topped with lemon yogurt, spiced chicken, chopped tomato, crumbled feta and parsley, on a plate
```

In order: `spiced-chicken-feta-toasts/season`, `spiced-chicken-feta-toasts/cook`, `spiced-chicken-feta-toasts/toast`, `spiced-chicken-feta-toasts/build`
