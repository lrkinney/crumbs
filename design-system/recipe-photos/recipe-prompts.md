# Recipe photo prompts

27 recipes need a photo, 14 sheets of 2.

## How to use

1. Open one Gemini chat. Upload `recipe-style-reference.png` (the 5 existing recipe photos on magenta, in this folder), paste the **Style prompt** and send both. Add: "Match the attached photos exactly and remember this for every image."
2. For each batch, paste the batch block. Ask for the largest image size and a wide (16:9) shape if it offers one.
3. Save the image as `recipe-batch-<number>.png`.
4. Run `node scripts/recipe-photos.mjs recipes sheet recipe-batch-<number>.png --batch <number>`.

## Style prompt

```
Match the attached reference photos exactly: each dish is on a round white plate or bowl, shot from directly above, soft even daylight, natural colours, realistic cookbook food photography, the same camera distance and how much of the plate the food fills.
Background: a flat, solid, pure magenta (#FF00FF) with no shadow, no gradient and no props. Only the plated dish on the background. No text, no logos, no hands, no cutlery, no napkins.
```

## Batch 1

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Wasabi-Garlic Prawns with Soba and Pak Choi: plated as one generous dinner portion, with wasabi, soy sauce, garlic, soba noodles, butter, prawns
2. Paprika-Butter Fish with Potatoes and Green Beans: plated as one generous dinner portion, with plain flour, basa fillet, salted butter, spring onions, garlic, smoked paprika
```

In order: `wasabi-garlic-prawns-with-soba-and-pak-choi`, `paprika-butter-fish-with-potatoes-and-green-beans`

## Batch 2

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Panang Chicken and Green Beans with Jasmine Rice: plated as one generous dinner portion, with coconut milk, panang curry paste, chicken breast, green beans, fish sauce, brown sugar
2. Thai Basil Beef Noodles with Broccoli: plated as one generous dinner portion, with wide rice noodles, garlic, birds eye chilli, sirloin steak, broccoli, thai basil
```

In order: `panang-chicken-and-green-beans-with-jasmine-rice`, `thai-basil-beef-noodles-with-broccoli`

## Batch 3

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Chicken and Egg Donburi with Cucumber: plated as one generous dinner portion, with dashi stock, mirin, sake, soy sauce, chicken thigh, onion
2. Lemon-Chive Gnocchi with Green Beans: plated as one generous dinner portion, with garlic, parsley, chives, pine nuts, vegetarian hard cheese, lemon
```

In order: `chicken-and-egg-donburi-with-cucumber`, `lemon-chive-gnocchi-with-green-beans`

## Batch 4

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Prawn Pad Thai with Beansprouts: plated as one generous dinner portion, with prawns, coriander, rice noodles, beansprouts, eggs, lime
2. Tahini Noodles with Lime-Cabbage Slaw: plated as one generous dinner portion, with red cabbage, sichuan peppercorns, coriander, lime, tahini, garlic
```

In order: `prawn-pad-thai-with-beansprouts`, `tahini-noodles-with-lime-cabbage-slaw`

## Batch 5

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Red Pesto Gnocchi with Chargrilled Vegetables: plated as one generous dinner portion, with gnocchi, prepared chargrilled vegetables, vegetarian red pesto, basil, vegetarian hard cheese
2. Salmon with Tartare Cream, Spinach and Potatoes: plated as one generous dinner portion, with salmon fillet, spinach, reduced fat creme fraiche, lemon, capers, parsley
```

In order: `red-pesto-gnocchi-with-chargrilled-vegetables`, `salmon-with-tartare-cream-spinach-and-potatoes`

## Batch 6

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Garlic Prawns with Peppers, Spinach and Rice: plated as one generous dinner portion, with garlic, bell pepper, prawns, soy sauce, spinach, rice
2. Prawn and Leek Frittata with Sourdough: plated as one generous dinner portion, with leeks, prawns, eggs, garlic herb cream cheese, sourdough bread
```

In order: `garlic-prawns-with-peppers-spinach-and-rice`, `prawn-and-leek-frittata-with-sourdough`

## Batch 7

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Kimchi Udon with Broccoli and Sesame Egg: plated as one generous dinner portion, with udon noodles, sesame oil, onion, ginger, broccoli, vegetarian kimchi
2. Sesame Tofu Noodles with Pak Choi and Snow Peas: plated as one generous dinner portion, with firm tofu, low sodium soy sauce, pak choi, snow peas, garlic, ginger
```

In order: `kimchi-udon-with-broccoli-and-sesame-egg`, `sesame-tofu-noodles-with-pak-choi-and-snow-peas`

## Batch 8

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Chorizo and Pickled-Pepper Penne: plated as one generous dinner portion, with penne, chorizo, canned cherry tomatoes, pickled chilli peppers, basil, parmesan
2. Creamy Mustard Gnocchi with Broccoli and Peas: plated as one generous dinner portion, with creme fraiche, dijon mustard, lemon, broccoli, gnocchi, frozen peas
```

In order: `chorizo-and-pickled-pepper-penne`, `creamy-mustard-gnocchi-with-broccoli-and-peas`

## Batch 9

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Teriyaki Tofu with Brown Rice and Spring Onions: plated as one generous dinner portion, with brown rice, soy sauce, mirin, ginger, honey, extra firm tofu
2. Cacio e Pepe with Lemon Rocket Salad: plated as one generous dinner portion, with spaghetti, butter, pecorino, rocket, lemon
```

In order: `teriyaki-tofu-with-brown-rice-and-spring-onions`, `cacio-e-pepe-with-lemon-rocket-salad`

## Batch 10

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Fajita Steak with Pepper Rice and Yogurt: plated as one generous dinner portion, with sirloin steak, fajita seasoning, mexican rice, roasted red peppers, lemon, parsley
2. Halloumi, Beetroot and Orange Salad with Pita: plated as one generous dinner portion, with red onion, apple cider vinegar, orange, rocket, cooked beetroot, halloumi
```

In order: `fajita-steak-with-pepper-rice-and-yogurt`, `halloumi-beetroot-and-orange-salad-with-pita`

## Batch 11

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Roasted Cauliflower with Pepper Salsa and Chickpea Couscous: plated as one generous dinner portion, with cauliflower, smoked paprika, roasted red peppers, black olives, parsley, capers
2. Roasted Vegetable Tacos with Smoky Kiwi Salsa: plated as one generous dinner portion, with baby corn, red onion, bell pepper, cumin seeds, kiwi, tomatoes
```

In order: `roasted-cauliflower-with-pepper-salsa-and-chickpea-couscous`, `roasted-vegetable-tacos-with-smoky-kiwi-salsa`

## Batch 12

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Peanut and Herb Noodles with Edamame: plated as one generous dinner portion, with rice vermicelli, mint, coriander, basil, lime, sweet chilli sauce
2. Pesto Chickpea and Mozzarella Sourdough with Rocket: plated as one generous dinner portion, with cooked chickpeas, lemon, vegetarian green pesto, sundried tomatoes, sourdough bread, garlic
```

In order: `peanut-and-herb-noodles-with-edamame`, `pesto-chickpea-and-mozzarella-sourdough-with-rocket`

## Batch 13

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Lemon Spaghetti with Asparagus, Leeks and Peas: plated as one generous dinner portion, with wholemeal spaghetti, asparagus, leeks, red chilli, garlic, frozen peas
2. Lemon-Garlic Salmon with Asparagus, Tomatoes and Bread: plated as one generous dinner portion, with salmon fillet, lemon, dijon mustard, garlic, asparagus, cherry tomatoes
```

In order: `lemon-spaghetti-with-asparagus-leeks-and-peas`, `lemon-garlic-salmon-with-asparagus-tomatoes-and-bread`

## Batch 14

```
Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.
1. Honey-Garlic Chicken with Rice and Broccoli: plated as one generous dinner portion, with chicken breast, plain flour, unsalted butter, garlic, apple cider vinegar, soy sauce
```

In order: `honey-garlic-chicken-with-rice-and-broccoli`
