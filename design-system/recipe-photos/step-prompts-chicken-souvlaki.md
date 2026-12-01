# Cook step photo prompts

6 step photos for chicken-souvlaki, 1 sheet of up to 6 (2 across). "Mince the garlic" uses the video and "Heat the oven" uses a headline number, so neither is here.

## How to use

1. Open one Gemini chat, paste the **Style prompt** and send it. Add: "Remember this style for every image."
2. Paste Batch 1. Ask for the largest size and a 4:3 shape. When you like the result, **attach that sheet to every later request** as the style reference.
3. Save each as `step-batch-<number>.png`.
4. Run `node scripts/recipe-photos.mjs steps sheet step-batch-<number>.png --batch <number> --recipe chicken-souvlaki --size 6`.

## Style prompt

```
Realistic cookbook food photography of one cooking step, landscape, shot from about 45° above, soft natural window light from the left, shallow depth of field.
Always the same kitchen: a light wooden cutting board, a warm off-white countertop, white ceramic bowls, a matte stainless steel pan. Warm, natural, slightly muted colours. Hands may appear (no face, no jewelry, plain short nails). No text, no logos, no packaging, no cutlery clutter.
Each photo is a full rectangle. Between the photos leave a wide, flat, solid pure magenta (#FF00FF) gutter so they never touch.
```

## Batch 1

```
Make ONE image: 6 separate landscape photos in a grid, 2 across and 3 down, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.
1. bite-size raw chicken pieces tossed with olive oil, lemon and dried oregano in a glass bowl, a hand mixing
2. golden roasted chicken pieces spaced out on a sheet pan, just out of the oven
3. diced cucumber, tomato and red onion in separate piles on a wooden board with a chef knife
4. creamy white yogurt sauce with a squeeze of lemon being stirred in a white bowl
5. a round pita warming in a dry pan, lightly puffed with toasted spots
6. a pita filled with roasted chicken, diced vegetables, yogurt sauce and crumbled feta, held over a plate
```

In order: `chicken-souvlaki/marinate`, `chicken-souvlaki/roast`, `chicken-souvlaki/veg`, `chicken-souvlaki/sauce`, `chicken-souvlaki/pita`, `chicken-souvlaki/serve`
