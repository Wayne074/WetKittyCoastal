/**
 * Size guide data (inches). Garment measurements are taken from the product
 * spec sheets for each blank we print on; the skater dress lists body
 * measurements. Generated Nov 28, 2026; tee tables updated Dec 8, 2026 for the heavyweight garment-dyed tees. Do not name suppliers on the site.
 */
export type SizeGuideTable = {
  key: string;
  label: string;
  /** "garment" = measured on the flat garment; "body" = your body. */
  kind: "garment" | "body";
  sizes: string[];
  rows: Array<{ label: string; values: string[] }>;
};

export const SIZE_GUIDE: SizeGuideTable[] = [
  {
    "key": "tee",
    "label": "Unisex Tees (relaxed fit)",
    "kind": "garment",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "rows": [
      {
        "label": "Length",
        "values": [
          "26.62",
          "28",
          "29.37",
          "30.75",
          "31.62",
          "32.5"
        ]
      },
      {
        "label": "Chest width (laid flat)",
        "values": [
          "18.25",
          "20.25",
          "22",
          "24",
          "26",
          "27.75"
        ]
      },
      {
        "label": "Sleeve length",
        "values": [
          "16.25",
          "17.75",
          "19",
          "20.5",
          "21.75",
          "23.25"
        ]
      }
    ]
  },
  {
    "key": "womens-tee",
    "label": "Women's Tees (boxy fit)",
    "kind": "garment",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "rows": [
      {
        "label": "Length",
        "values": [
          "20",
          "21",
          "22",
          "23",
          "24"
        ]
      },
      {
        "label": "Chest width (laid flat)",
        "values": [
          "18.25",
          "20.25",
          "22",
          "24",
          "26"
        ]
      },
      {
        "label": "Sleeve length",
        "values": [
          "15.62",
          "16.5",
          "17.37",
          "18.37",
          "19.25"
        ]
      }
    ]
  },
  {
    "key": "baby-tee",
    "label": "Women's Raglan Baby Tees & Babydolls",
    "kind": "garment",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "rows": [
      {
        "label": "Length",
        "values": [
          "19",
          "19 5/8",
          "20 3/8",
          "21 1/8",
          "21 7/8"
        ]
      },
      {
        "label": "Chest width (laid flat)",
        "values": [
          "14",
          "14 3/4",
          "15 3/4",
          "16 3/4",
          "17 3/4"
        ]
      }
    ]
  },
  {
    "key": "crop-tank",
    "label": "Crop Tank",
    "kind": "garment",
    "sizes": [
      "XS",
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "rows": [
      {
        "label": "Length",
        "values": [
          "12.25",
          "12.62",
          "13",
          "13.37",
          "13.75",
          "14.25"
        ]
      },
      {
        "label": "Chest width (laid flat)",
        "values": [
          "13.25",
          "14",
          "14.75",
          "15.75",
          "16.75",
          "17.75"
        ]
      }
    ]
  },
  {
    "key": "hoodie",
    "label": "Pullover Hoodies",
    "kind": "garment",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL",
      "4XL",
      "5XL"
    ],
    "rows": [
      {
        "label": "Length",
        "values": [
          "27",
          "28",
          "29",
          "30",
          "31",
          "32",
          "33",
          "34"
        ]
      },
      {
        "label": "Chest width (laid flat)",
        "values": [
          "20",
          "22",
          "24",
          "26",
          "28",
          "30",
          "32",
          "34"
        ]
      },
      {
        "label": "Sleeve length",
        "values": [
          "33.5",
          "34.5",
          "35.5",
          "36.5",
          "37.5",
          "38.5",
          "39.5",
          "40.5"
        ]
      }
    ]
  },
  {
    "key": "zip-hoodie",
    "label": "Zip Hoodies",
    "kind": "garment",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL",
      "4XL",
      "5XL"
    ],
    "rows": [
      {
        "label": "Length",
        "values": [
          "27",
          "28",
          "29",
          "30",
          "31",
          "32",
          "33",
          "34"
        ]
      },
      {
        "label": "Chest width (laid flat)",
        "values": [
          "19.25",
          "21.25",
          "23.25",
          "25.25",
          "27.25",
          "29.25",
          "31.25",
          "32.25"
        ]
      },
      {
        "label": "Sleeve length",
        "values": [
          "33.5",
          "34.5",
          "35.5",
          "36.5",
          "37.5",
          "38.5",
          "39.5",
          "40.5"
        ]
      }
    ]
  },
  {
    "key": "letterman",
    "label": "Letterman Jacket",
    "kind": "garment",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "rows": [
      {
        "label": "Chest width (laid flat)",
        "values": [
          "19.20",
          "20.80",
          "22.40",
          "24",
          "25.6",
          "27.2"
        ]
      },
      {
        "label": "Length",
        "values": [
          "26",
          "27.2",
          "28.4",
          "29.6",
          "30.8",
          "32"
        ]
      },
      {
        "label": "Sleeve length",
        "values": [
          "25.2",
          "26",
          "26.8",
          "27.6",
          "28.4",
          "29.2"
        ]
      }
    ]
  },
  {
    "key": "skater-dress",
    "label": "Skater Dress",
    "kind": "body",
    "sizes": [
      "XS",
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "rows": [
      {
        "label": "Chest",
        "values": [
          "33.07",
          "34.65",
          "36.22",
          "39.37",
          "42.52",
          "45.67",
          "48.82"
        ]
      },
      {
        "label": "Waist",
        "values": [
          "25.20",
          "26.77",
          "28.35",
          "31.50",
          "34.65",
          "37.80",
          "40.94"
        ]
      },
      {
        "label": "Hips",
        "values": [
          "35.43",
          "37.01",
          "38.58",
          "41.73",
          "44.88",
          "48.03",
          "51.18"
        ]
      }
    ]
  }
];

/** Which size-guide table fits a product, by its storefront title. */
export function sizeGuideKey(title: string): string | null {
  const t = title.toLowerCase();
  if (/letterman/.test(t)) return "letterman";
  if (/skater dress/.test(t)) return "skater-dress";
  if (/crop tank/.test(t)) return "crop-tank";
  if (/zip hoodie|\bzip\b/.test(t)) return "zip-hoodie";
  if (/hoodie|pullover/.test(t)) return "hoodie";
  if (/raglan|babydoll|baby tee/.test(t)) return "baby-tee";
  if (/women.s tee/.test(t)) return "womens-tee";
  if (/\btee\b/.test(t)) return "tee";
  return null;
}
