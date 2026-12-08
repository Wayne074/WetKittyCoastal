# Heavyweight tee switch (Comfort Colors), Dec 8, 2026

Status: **preview only.** Nothing in Printful has been changed. The swap and the production deploy wait for Wayne's OK.

## What switches
- 22 unisex tee listings (11 designs x front/back print), Gildan 64000 -> **Comfort Colors 1717** (6.1 oz, garment-dyed, relaxed fit). 1,320 variants.
- 6 women's tee listings (3 designs x front/back), Gildan 64000L -> **Comfort Colors 3023CL** (6.1 oz, garment-dyed, boxy fit). 90 variants switch, 150 held (see below).
- Retail stays **$34.00** on every variant. Hoodies, hats, stickers, flags, towel, dress, koozie and jacket don't change.

## Kept on purpose (not gaps)
Per Wayne (Dec 8), babydolls and crops stay exactly as they are:
- Wet Kitty Brand Mark Babydoll (Front 475067704, Back 476306462)
- Salty Soul Wild Heart Women's Raglan Baby Tee (Front 476306159, Back 475065897)
- Wet Kitty Coastal Highway Women's Raglan Baby Tee (Front 475052995, Back 476301524)
- Wet Kitty Brand Mark Crop Tank (475047937)

## Color map
Unisex 64000 -> 1717 (every current color has a match):
| Now | Comfort Colors | Match |
|---|---|---|
| Black | Black | exact |
| White | White | exact |
| Natural | Ivory | very close |
| Navy | True Navy | close |
| Sand | Khaki | close |
| Daisy | Mustard | close |
| Coral Silk | Crunchberry | close |
| Heliconia | Neon Pink | close |
| Light Blue | Chambray | close |
| Orange | Burnt Orange | close |
| Sapphire | Mystic Blue | approximate (softer, less saturated blue) |
| Tropical Blue | Seafoam | approximate (greener, more muted) |

Women's 64000L -> 3023CL (3023CL only comes in Black, Ivory, Orchid, Pepper, White):
| Now | Comfort Colors | Match |
|---|---|---|
| Black | Black | exact |
| White | White | exact |
| Azalea | Orchid | approximate (paler pink) |
| Navy | none | **held** |
| Royal | none | **held** |
| Red | none | **held** |
| Irish Green | none | **held** |
| Sport Grey | none (Pepper is dark charcoal, not heather grey) | **held** |

Held women's colors stay exactly as they are in Printful (nothing deleted) and are hidden on the preview. Wayne decides: drop them, keep them on the old blank, or replace with Ivory/Pepper.

## Cost per shirt (Printful base, one print side)
| Size | 1717 unisex | was 64000 | 3023CL women's | was 64000L |
|---|---|---|---|---|
| S-XL | $15.60 | $9.63 | $15.25 | $9.44 |
| 2XL | $17.60 | $11.63 | $17.25 | $11.44 |
| 3XL | $19.60 | $13.63 | n/a | n/a |

## Other notes
- The new blanks have no inside-label print; 8 listings (Coastal Lifestyle and Wave Apparel tees, unisex and women's) lose their printed inside neck label.
- Placement: same artwork file and same Printful default placement (art fit to the 12x16 in print area) as today.
- Mockups: generated with the Printful mockup generator, saved in `client/public/images/cc/` and mapped in `server/_core/comfort-colors-mockups.json`. Shown when `COMFORT_COLORS_CATALOG=true`.

## Running the swap later
`docs/comfort-colors/swap-plan.json` maps every tee sync variant to its new catalog variant and file.
```
node scripts/printful-tee-swap.mjs                     # dry run
node scripts/printful-tee-swap.mjs --only=476302437    # try one listing
node scripts/printful-tee-swap.mjs --execute           # all
```
Then set `COMFORT_COLORS_CATALOG=true` on Hostinger and deploy.
