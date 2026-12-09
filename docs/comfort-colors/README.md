# Heavyweight tee switch (Comfort Colors), Dec 8, 2026

Status: **preview only.** Nothing in Printful has been changed. The swap and the production deploy wait for Wayne's OK.

## What switches
- 22 unisex tee listings (11 designs x front/back print), Gildan 64000 -> **Comfort Colors 1717** (6.1 oz, garment-dyed, relaxed fit). 1,320 variants.
- 6 women's tee listings (3 designs x front/back), Gildan 64000L -> **Comfort Colors 3023CL** (6.1 oz, garment-dyed, boxy fit). 150 variants switch (5 colors x 5 sizes x 6 listings); 90 duplicate-color variants are folded in. Nothing is held.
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
| Navy | Black | close (Black wins the listing; Navy is folded in, not listed twice) |
| Royal | Pepper | approximate (dark charcoal instead of blue) |
| Red | Orchid | approximate (nearest of the five; folded into Azalea, which already maps to Orchid) |
| Irish Green | Ivory | approximate; folded into Sport Grey, which also maps to Ivory |
| Sport Grey | Ivory | approximate (neutral light) |

Result: every women's tee listing shows 5 colors (Black, White, Orchid, Pepper, Ivory), 25 variants each. Navy, Red and Irish Green are not listed separately because their closest color is already on the listing (15 variants per listing, 90 total, folded in). No color appears twice on any listing. Nothing is deleted in Printful; the swap script lists those variants as DROP and leaves them untouched until Wayne says to hide or remove them.

## Cost per shirt (Printful base, one print side)
| Size | 1717 unisex | was 64000 | 3023CL women's | was 64000L |
|---|---|---|---|---|
| S-XL | $15.60 | $9.63 | $15.25 | $9.44 |
| 2XL | $17.60 | $11.63 | $17.25 | $11.44 |
| 3XL | $19.60 | $13.63 | n/a | n/a |

## Other notes
- The new blanks have no inside-label print; 8 listings (Coastal Lifestyle and Wave Apparel tees, unisex and women's) lose their printed inside neck label. Wayne OK'd dropping it (Dec 8).
- Placement: same artwork file and same Printful default placement (art fit to the 12x16 in print area) as today.
- Mockups: generated with the Printful mockup generator, saved in `client/public/images/cc/` and mapped in `server/_core/comfort-colors-mockups.json`. Shown when `COMFORT_COLORS_CATALOG=true`.

## Running the swap later
`docs/comfort-colors/swap-plan.json` maps every tee sync variant to its new catalog variant and file.
```
node scripts/printful-tee-swap.mjs                     # dry run
node scripts/printful-tee-swap.mjs --only=476302437    # try one listing
node scripts/printful-tee-swap.mjs --execute           # all
```
Checkout delivery estimate: the Stripe checkout session is named "Standard shipping, ships within 5 business days" (or "Free standard shipping, ships within 5 business days" when shipping is free) with a delivery estimate of 7 to 12 business days when a Stripe TEST key is used, or when `CHECKOUT_SHIPS_WITHIN_ESTIMATE=true`. Live Stripe shipping rates/settings are not touched (the estimate is set per session in code).

Then set `COMFORT_COLORS_CATALOG=true` on Hostinger and deploy.
