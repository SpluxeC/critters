/* Phase 11.29.1 — deterministic settlement composition, candidates only. */
(function(root){
'use strict';
const PLANS={
 "0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31": {
  "name": "Hinode Village",
  "option": "C",
  "homes": [
   {
    "id": "hoshino-0648d223e338579386ab",
    "name": "Player home",
    "fence": "white",
    "layout": "front",
    "art": [
     "mailbox",
     "flower-cluster",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-f16708718edc5afd965c",
    "name": "Neighbor cottage",
    "fence": "none",
    "layout": "garden",
    "art": [
     "wood-bench",
     "flower-cluster"
    ]
   },
   {
    "id": "hoshino-287ca59d800d55ff8190",
    "name": "Garden cottage",
    "fence": "brown",
    "layout": "side",
    "art": [
     "vegetable-bed",
     "water-barrel"
    ]
   },
   {
    "id": "hoshino-36b236d5476e5226a33d",
    "name": "Riverside cottage",
    "fence": "none",
    "layout": "garden",
    "art": [
     "fern-cluster",
     "woodpile"
    ]
   }
  ],
  "parks": [
   {
    "id": "0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31:green:0",
    "name": "Orchard green",
    "rect": [
     31,
     14,
     41,
     19
    ],
    "art": [
     "wood-bench",
     "flower-cluster",
     "leafy-shrub"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-e56523f09f6152ae8496",
    "name": "Research laboratory",
    "layout": "compact",
    "art": [
     "flower-planter",
     "noticeboard"
    ]
   }
  ]
 },
 "29076a8a-1935-4865-9855-e466f7af7305": {
  "name": "Komorebi Town",
  "option": "A",
  "homes": [
   {
    "id": "hoshino-709cb70acfc55cf7804d",
    "name": "Market house",
    "fence": "none",
    "layout": "compact",
    "art": [
     "produce-basket",
     "ceramic-jars"
    ]
   },
   {
    "id": "hoshino-bb498f82fb2f52c2beee",
    "name": "Orchard cottage",
    "fence": "brown",
    "layout": "side",
    "art": [
     "vegetable-bed",
     "produce-basket"
    ]
   },
   {
    "id": "hoshino-dd056e53cf935d42b7ed",
    "name": "Townhouse",
    "fence": "none",
    "layout": "compact",
    "art": [
     "flower-planter"
    ]
   },
   {
    "id": "hoshino-439133ee8a4457f2b414",
    "name": "Gardener cottage",
    "fence": "white",
    "layout": "partial",
    "art": [
     "flower-cluster",
     "leafy-shrub"
    ]
   }
  ],
  "parks": [
   {
    "id": "29076a8a-1935-4865-9855-e466f7af7305:green:0",
    "name": "Botanical garden",
    "rect": [
     46,
     34,
     53,
     38
    ],
    "art": [
     "wood-bench",
     "flower-cluster",
     "fern-cluster"
    ]
   },
   {
    "id": "29076a8a-1935-4865-9855-e466f7af7305:green:1",
    "name": "Market square",
    "rect": [
     30,
     15,
     38,
     19
    ],
    "art": [
     "stone-flower-planter"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-6b9c7bc5109559ccbd49",
    "name": "Grass Gym",
    "layout": "compact",
    "art": [
     "flower-planter"
    ]
   },
   {
    "id": "hoshino-48be58fba5775771a5a1",
    "name": "Critter Center",
    "layout": "compact",
    "art": [
     "wood-bench",
     "flower-cluster"
    ]
   },
   {
    "id": "hoshino-71228e4fafc650ac8e90",
    "name": "Critter Shop",
    "layout": "compact",
    "art": [
     "stacked-crates",
     "bicycle-rack"
    ]
   }
  ]
 },
 "86dd4d8e-d8fe-4d06-aa44-2547d549c552": {
  "name": "Mizuhama City",
  "option": "C",
  "homes": [
   {
    "id": "hoshino-rp3-0a412c0283365cabaa6f",
    "name": "West bank house",
    "fence": "white",
    "layout": "side",
    "art": [
     "flower-cluster",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-rp3-952d1d545e2558dabc3b",
    "name": "Canal cottage",
    "fence": "none",
    "layout": "garden",
    "art": [
     "flower-planter",
     "wood-bench"
    ]
   },
   {
    "id": "hoshino-rp3-ca8e555a503450f5a859",
    "name": "Market residence",
    "fence": "none",
    "layout": "compact",
    "art": [
     "produce-basket"
    ]
   },
   {
    "id": "hoshino-rp3-784b924282065a6898ab",
    "name": "East bank house",
    "fence": "none",
    "layout": "garden",
    "art": [
     "flower-cluster",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-rp3-76f6b05d93e25d4caa7f",
    "name": "Hill residence",
    "fence": "white",
    "layout": "partial",
    "art": [
     "leafy-shrub",
     "flower-cluster"
    ]
   },
   {
    "id": "hoshino-rp3-5019bfd952185b318cbd",
    "name": "Ferry worker house",
    "fence": "brown",
    "layout": "side",
    "art": [
     "rope-coil",
     "stacked-crates"
    ]
   },
   {
    "id": "hoshino-rp3-53583ad19ff255f1bea6",
    "name": "Harbor residence",
    "fence": "none",
    "layout": "compact",
    "art": [
     "water-barrel",
     "flower-planter"
    ]
   }
  ],
  "parks": [
   {
    "id": "86dd4d8e-d8fe-4d06-aa44-2547d549c552:green:0",
    "name": "East bank waterfront park",
    "rect": [
     59,
     28,
     64,
     32
    ],
    "art": [
     "wood-bench",
     "flower-cluster",
     "leafy-shrub"
    ]
   },
   {
    "id": "86dd4d8e-d8fe-4d06-aa44-2547d549c552:green:1",
    "name": "Harbor promenade",
    "rect": [
     47,
     22,
     62,
     26
    ],
    "art": [
     "stone-flower-planter",
     "wood-bench"
    ]
   },
   {
    "id": "86dd4d8e-d8fe-4d06-aa44-2547d549c552:green:2",
    "name": "West bank pocket",
    "rect": [
     12,
     16,
     20,
     22
    ],
    "art": [
     "flower-cluster",
     "wood-bench"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp3-7cf8bff4389d5fc18262",
    "name": "Harbor office",
    "layout": "compact",
    "art": [
     "noticeboard",
     "rope-coil"
    ]
   }
  ]
 },
 "80d152d3-6b3f-4ed1-af5b-6cb7871f6a15": {
  "name": "Kagehara Town",
  "option": "B",
  "homes": [
   {
    "id": "hoshino-rp7-d70ba8c06ded584f89b7",
    "name": "Archivist cottage",
    "fence": "none",
    "layout": "garden",
    "art": [
     "stone-lantern",
     "flower-cluster"
    ]
   },
   {
    "id": "hoshino-rp7-b3ad59657f1c53788999",
    "name": "Courtyard home",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "stone-flower-planter",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-rp7-9f127c50dbc65a9482ba",
    "name": "Lantern keeper home",
    "fence": "none",
    "layout": "utility",
    "art": [
     "stone-lantern",
     "woodpile"
    ]
   }
  ],
  "parks": [
   {
    "id": "80d152d3-6b3f-4ed1-af5b-6cb7871f6a15:green:0",
    "name": "Memorial garden",
    "rect": [
     28,
     31,
     34,
     35
    ],
    "art": [
     "memorial-stone",
     "stone-lantern",
     "fern-cluster"
    ]
   },
   {
    "id": "80d152d3-6b3f-4ed1-af5b-6cb7871f6a15:green:1",
    "name": "Quiet courtyard",
    "rect": [
     39,
     36,
     49,
     39
    ],
    "art": [
     "stone-lantern",
     "stone-flower-planter"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp7-9cf443417a2b5112810c",
    "name": "Memorial archive",
    "layout": "compact",
    "art": [
     "memorial-stone",
     "stone-flower-planter"
    ]
   },
   {
    "id": "hoshino-rp7-d272546f108e51198d77",
    "name": "Excavation station",
    "layout": "compact",
    "art": [
     "stacked-crates"
    ]
   }
  ]
 },
 "7e3ceebf-05df-429e-b454-045a5ed23e3e": {
  "name": "Kirisawa Town",
  "option": "B",
  "homes": [
   {
    "id": "hoshino-rp4-639e3d42e400555580c7",
    "name": "Reed worker house",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "produce-basket",
     "cattails"
    ]
   },
   {
    "id": "hoshino-rp4-4b6a6913add95173bc79",
    "name": "Herbalist cottage",
    "fence": "brown",
    "layout": "side",
    "art": [
     "vegetable-bed",
     "flower-cluster"
    ]
   },
   {
    "id": "hoshino-rp4-0d120050cf695147ac27",
    "name": "Surveyor house",
    "fence": "none",
    "layout": "compact",
    "art": [
     "noticeboard"
    ]
   },
   {
    "id": "hoshino-rp4-07ab97a5046b50b68490",
    "name": "East bank house",
    "fence": "none",
    "layout": "garden",
    "art": [
     "fern-cluster",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-rp4-c8d2fa31279b5adf9536",
    "name": "Raised garden house",
    "fence": "white",
    "layout": "partial",
    "art": [
     "flower-planter",
     "flower-cluster"
    ]
   }
  ],
  "parks": [
   {
    "id": "7e3ceebf-05df-429e-b454-045a5ed23e3e:green:0",
    "name": "Wetland research garden",
    "rect": [
     4,
     21,
     13,
     27
    ],
    "art": [
     "fern-cluster",
     "wood-bench",
     "wildflower-grass"
    ]
   },
   {
    "id": "7e3ceebf-05df-429e-b454-045a5ed23e3e:green:1",
    "name": "Southern boardwalk pockets",
    "rect": [
     30,
     38,
     42,
     43
    ],
    "art": [
     "fern-cluster",
     "flower-cluster"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp4-3ff8f1659b7e5a118ef2",
    "name": "Wetland field station",
    "layout": "compact",
    "art": [
     "noticeboard",
     "fern-cluster"
    ]
   }
  ]
 },
 "56646d5d-5fc1-4863-a1ea-86b03661953b": {
  "name": "Kazehara Village",
  "option": "C",
  "homes": [
   {
    "id": "hoshino-rp6-3820c1dd573954b8acc1",
    "name": "Kite maker home",
    "fence": "brown",
    "layout": "corner",
    "art": [
     "flower-cluster",
     "woodpile"
    ]
   },
   {
    "id": "hoshino-rp6-f168587e0a4c52e69a82",
    "name": "Glider cottage",
    "fence": "none",
    "layout": "garden",
    "art": [
     "wind-vane",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-rp6-a25d270efc8f5de1a90b",
    "name": "Garden cottage",
    "fence": "white",
    "layout": "front",
    "art": [
     "flower-cluster",
     "vegetable-bed"
    ]
   },
   {
    "id": "hoshino-rp6-a863c2854f445e57bf5b",
    "name": "Windbreak house",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "leafy-shrub",
     "woodpile"
    ]
   }
  ],
  "parks": [
   {
    "id": "56646d5d-5fc1-4863-a1ea-86b03661953b:green:0",
    "name": "Wind garden",
    "rect": [
     23,
     20,
     39,
     33
    ],
    "art": [
     "windmill",
     "wildflower-grass",
     "wood-bench"
    ]
   },
   {
    "id": "56646d5d-5fc1-4863-a1ea-86b03661953b:green:1",
    "name": "Observation plaza",
    "rect": [
     24,
     17,
     38,
     19
    ],
    "art": [
     "wood-bench",
     "wind-vane"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp6-b618f26b5e1551fcadff",
    "name": "Wind observatory",
    "layout": "compact",
    "art": [
     "windmill",
     "wind-vane"
    ]
   }
  ]
 },
 "b4e75aa5-d4a1-4b90-b065-807a1ea1209e": {
  "name": "Reedbank Village",
  "option": "A",
  "homes": [
   {
    "id": "hoshino-rp3-6d1f3f0cb52150118f9b",
    "name": "Reed cottage",
    "fence": "none",
    "layout": "garden",
    "art": [
     "fern-cluster",
     "flower-cluster"
    ]
   },
   {
    "id": "hoshino-rp3-7cea19ffb6895fe5b800",
    "name": "Woodworker cottage",
    "fence": "brown",
    "layout": "side",
    "art": [
     "woodpile",
     "stacked-crates",
     "water-barrel"
    ]
   },
   {
    "id": "hoshino-rp3-88384565b8de59fc9a5b",
    "name": "Orchard cottage",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "wildflower-grass",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-rp3-de765530e991516097b4",
    "name": "Riverside cottage",
    "fence": "none",
    "layout": "utility",
    "art": [
     "fishing-net",
     "fern-cluster"
    ]
   }
  ],
  "parks": [
   {
    "id": "b4e75aa5-d4a1-4b90-b065-807a1ea1209e:green:0",
    "name": "Woodland commons",
    "rect": [
     10,
     23,
     17,
     28
    ],
    "art": [
     "fern-cluster",
     "wildflower-grass",
     "wood-bench"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp3-9698915c9e2f52b2ad0c",
    "name": "Trail supply shop",
    "layout": "compact",
    "art": [
     "stacked-crates",
     "noticeboard"
    ]
   }
  ]
 },
 "1ccfcb26-8c0a-41af-8738-1b76077ce233": {
  "name": "Ishimine City",
  "option": "C",
  "homes": [
   {
    "id": "hoshino-rp5-afff082ad0b45085be77",
    "name": "Stoneworker house",
    "fence": "none",
    "layout": "utility",
    "art": [
     "stone-blocks",
     "stonecutting-bench"
    ]
   },
   {
    "id": "hoshino-rp5-ebd5cac5081b56f88662",
    "name": "Ridge cottage",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "leafy-shrub",
     "moss-rock"
    ]
   },
   {
    "id": "hoshino-rp5-235c601f697a5788bcab",
    "name": "Carver residence",
    "fence": "none",
    "layout": "utility",
    "art": [
     "stonecutting-bench"
    ]
   },
   {
    "id": "hoshino-rp5-d3346a60c78b599eaa29",
    "name": "Miner family home",
    "fence": "none",
    "layout": "compact",
    "art": [
     "stacked-crates"
    ]
   },
   {
    "id": "hoshino-rp5-31d51453ea6d572eb796",
    "name": "Terrace house",
    "fence": "none",
    "layout": "garden",
    "art": [
     "stone-flower-planter"
    ]
   },
   {
    "id": "hoshino-rp5-81c56671390f5d778059",
    "name": "Overlook cottage",
    "fence": "brown",
    "layout": "side",
    "art": [
     "wood-bench",
     "leafy-shrub"
    ]
   }
  ],
  "parks": [
   {
    "id": "1ccfcb26-8c0a-41af-8738-1b76077ce233:green:0",
    "name": "Mineral terrace park",
    "rect": [
     46,
     40,
     61,
     45
    ],
    "art": [
     "mineral-outcrop",
     "wood-bench",
     "leafy-shrub"
    ]
   },
   {
    "id": "1ccfcb26-8c0a-41af-8738-1b76077ce233:green:1",
    "name": "Civic plaza",
    "rect": [
     22,
     26,
     40,
     29
    ],
    "art": [
     "stone-flower-planter"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp5-c75c319ab25554249deb",
    "name": "Lapidary workshop",
    "layout": "compact",
    "art": [
     "stone-blocks",
     "stonecutting-bench"
    ]
   }
  ]
 },
 "a9360319-fcb5-4454-a8b7-f291ce58f951": {
  "name": "Yukimine City",
  "option": "A",
  "homes": [
   {
    "id": "hoshino-rp6-92562692bf155460b118",
    "name": "Snowberry cottage",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "snow-shrub",
     "snow-woodpile"
    ]
   },
   {
    "id": "hoshino-rp6-09036d5db9f35dcfa308",
    "name": "Ridge family house",
    "fence": "none",
    "layout": "garden",
    "art": [
     "snow-shrub"
    ]
   },
   {
    "id": "hoshino-rp6-d040978311145b419454",
    "name": "Weaver home",
    "fence": "none",
    "layout": "utility",
    "art": [
     "produce-basket",
     "snow-woodpile"
    ]
   },
   {
    "id": "hoshino-rp6-634a65f5744057be8fdf",
    "name": "Weather keeper home",
    "fence": "brown",
    "layout": "side",
    "art": [
     "snow-shrub"
    ]
   },
   {
    "id": "hoshino-rp6-571bd8bfbf315e1ab3ca",
    "name": "North shelter",
    "fence": "none",
    "layout": "compact",
    "art": [
     "snow-woodpile"
    ]
   },
   {
    "id": "hoshino-rp6-d7d1340138b957a7b6fd",
    "name": "Summit residence",
    "fence": "none",
    "layout": "compact",
    "art": [
     "snow-shrub"
    ]
   }
  ],
  "parks": [
   {
    "id": "a9360319-fcb5-4454-a8b7-f291ce58f951:green:0",
    "name": "Sheltered winter park",
    "rect": [
     22,
     25,
     53,
     38
    ],
    "art": [
     "snow-bench",
     "snow-shrub",
     "snow-boulder"
    ]
   },
   {
    "id": "a9360319-fcb5-4454-a8b7-f291ce58f951:green:1",
    "name": "Alpine pocket",
    "rect": [
     42,
     17,
     52,
     20
    ],
    "art": [
     "snow-shrub"
    ]
   }
  ],
  "frontages": []
 },
 "ae9d4f83-e181-4cf5-a29a-add4f42aced4": {
  "name": "Inaho Village",
  "option": "A",
  "homes": [
   {
    "id": "hoshino-rp6-c1f7bb75d3d0559cae2c",
    "name": "Rice grower home",
    "fence": "brown",
    "layout": "side",
    "art": [
     "vegetable-bed",
     "produce-basket",
     "water-barrel"
    ]
   },
   {
    "id": "hoshino-rp6-50dcdb2dbb7a56fa8055",
    "name": "Mill cottage",
    "fence": "none",
    "layout": "utility",
    "art": [
     "grain-sacks",
     "hay-bales"
    ]
   },
   {
    "id": "hoshino-rp6-ab4caaeee30e502284cf",
    "name": "Seed keeper house",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "vegetable-bed",
     "produce-basket"
    ]
   }
  ],
  "parks": [
   {
    "id": "ae9d4f83-e181-4cf5-a29a-add4f42aced4:green:0",
    "name": "Cooperative green",
    "rect": [
     24,
     17,
     32,
     22
    ],
    "art": [
     "wildflower-grass",
     "wood-bench",
     "produce-basket"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp6-01d90ae61dd5577b99c6",
    "name": "Rice cooperative",
    "layout": "compact",
    "art": [
     "produce-basket",
     "noticeboard"
    ]
   },
   {
    "id": "hoshino-rp6-9333ea9d81985c68821a",
    "name": "Basin supplies",
    "layout": "compact",
    "art": [
     "grain-sacks"
    ]
   }
  ]
 },
 "f0fc34ec-9f6c-4124-84c0-b97826d91927": {
  "name": "Kawanami Village",
  "option": "C",
  "homes": [
   {
    "id": "hoshino-rp6-01719908ac0653d29e7a",
    "name": "Boatwright cottage",
    "fence": "none",
    "layout": "utility",
    "art": [
     "rowboat",
     "rope-coil",
     "stacked-crates"
    ]
   },
   {
    "id": "hoshino-rp6-189fba8e850f58e9a406",
    "name": "Canal family home",
    "fence": "none",
    "layout": "garden",
    "art": [
     "flower-cluster",
     "flower-planter"
    ]
   },
   {
    "id": "hoshino-rp6-af8edf9cab8a56bf8949",
    "name": "Reed cottage",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "fern-cluster",
     "leafy-shrub"
    ]
   }
  ],
  "parks": [
   {
    "id": "f0fc34ec-9f6c-4124-84c0-b97826d91927:green:0",
    "name": "Canal-side garden",
    "rect": [
     5,
     25,
     13,
     25
    ],
    "art": [
     "wood-bench",
     "fern-cluster",
     "wildflower-grass"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp6-feb6974cf69753b5ade2",
    "name": "Crossing office",
    "layout": "compact",
    "art": [
     "noticeboard",
     "mooring-post"
    ]
   }
  ]
 },
 "9b1db008-8861-4a7d-9300-1f28efe4c09f": {
  "name": "Akebana City",
  "option": "B",
  "homes": [
   {
    "id": "hoshino-rp5-6000666f37d75e589bc2",
    "name": "Kiln family house",
    "fence": "brown",
    "layout": "side",
    "art": [
     "pottery-display",
     "ceramic-jars"
    ]
   },
   {
    "id": "hoshino-rp5-48b55e49853e5cf89bb1",
    "name": "West ridge cottage",
    "fence": "none",
    "layout": "garden",
    "art": [
     "moss-rock",
     "leafy-shrub"
    ]
   },
   {
    "id": "hoshino-rp5-635267a9cf3f54aeb968",
    "name": "Garden house",
    "fence": "white",
    "layout": "partial",
    "art": [
     "leafy-shrub",
     "basalt-planter"
    ]
   },
   {
    "id": "hoshino-rp5-20ef287a6c365b2b8069",
    "name": "Glassworker home",
    "fence": "none",
    "layout": "utility",
    "art": [
     "glass-sculpture",
     "ceramic-jars"
    ]
   },
   {
    "id": "hoshino-rp5-17aa96557ba15baf90ed",
    "name": "East market house",
    "fence": "none",
    "layout": "compact",
    "art": [
     "pottery-display"
    ]
   },
   {
    "id": "hoshino-rp5-c6c67c38b5c055c488b8",
    "name": "Researcher residence",
    "fence": "none",
    "layout": "compact",
    "art": [
     "basalt-planter"
    ]
   }
  ],
  "parks": [
   {
    "id": "9b1db008-8861-4a7d-9300-1f28efe4c09f:green:0",
    "name": "Thermal garden",
    "rect": [
     53,
     20,
     63,
     28
    ],
    "art": [
     "basalt-planter",
     "glass-sculpture",
     "wood-bench"
    ]
   },
   {
    "id": "9b1db008-8861-4a7d-9300-1f28efe4c09f:green:1",
    "name": "Southern plaza",
    "rect": [
     22,
     39,
     50,
     43
    ],
    "art": [
     "pottery-display",
     "basalt-planter"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp5-47208267ce455f449bbb",
    "name": "Kiln workshop",
    "layout": "compact",
    "art": [
     "brick-kiln",
     "ceramic-jars"
    ]
   }
  ]
 },
 "01f27797-42c4-4f2b-ad2a-34a47240ef8a": {
  "name": "Takamine City",
  "option": "B",
  "homes": [
   {
    "id": "hoshino-rp7-c6272ee2ecae5de08ba8",
    "name": "East ridge home",
    "fence": "none",
    "layout": "compact",
    "art": [
     "stone-flower-planter"
    ]
   },
   {
    "id": "hoshino-rp7-d07482d798445816ae83",
    "name": "West ridge home",
    "fence": "none",
    "layout": "garden",
    "art": [
     "leafy-shrub",
     "wood-bench"
    ]
   },
   {
    "id": "hoshino-rp7-93986176ff445f238de6",
    "name": "Caretaker house",
    "fence": "brown",
    "layout": "side",
    "art": [
     "woodpile",
     "stacked-crates"
    ]
   },
   {
    "id": "hoshino-rp7-439cbc282f6252819d20",
    "name": "Spectator cottage",
    "fence": "none",
    "layout": "compact",
    "art": [
     "flower-cluster",
     "wood-bench"
    ]
   }
  ],
  "parks": [
   {
    "id": "01f27797-42c4-4f2b-ad2a-34a47240ef8a:green:0",
    "name": "West training court",
    "rect": [
     26,
     29,
     36,
     40
    ],
    "art": [
     "training-equipment",
     "civic-banner"
    ]
   },
   {
    "id": "01f27797-42c4-4f2b-ad2a-34a47240ef8a:green:1",
    "name": "East spectator court",
    "rect": [
     42,
     29,
     52,
     40
    ],
    "art": [
     "wood-bench",
     "stone-flower-planter"
    ]
   },
   {
    "id": "01f27797-42c4-4f2b-ad2a-34a47240ef8a:green:2",
    "name": "Civic approach",
    "rect": [
     22,
     13,
     56,
     15
    ],
    "art": [
     "civic-banner",
     "stone-flower-planter"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp7-498df8f5ca7e51d596f9",
    "name": "Visitor lodge",
    "layout": "compact",
    "art": [
     "stone-flower-planter",
     "civic-banner"
    ]
   },
   {
    "id": "hoshino-rp7-9dabd3e4fa1a5b3b825e",
    "name": "Training pavilion",
    "layout": "compact",
    "art": [
     "training-equipment"
    ]
   }
  ]
 },
 "73066aae-5fdb-4f35-ac41-ec8cd5d6dc5e": {
  "name": "Aonagi Town",
  "option": "C",
  "homes": [
   {
    "id": "hoshino-rp6-4853f8d75ca3512086e1",
    "name": "Fisher cottage",
    "fence": "none",
    "layout": "utility",
    "art": [
     "fishing-net",
     "water-barrel",
     "rope-coil"
    ]
   },
   {
    "id": "hoshino-rp6-4d31bf17945c5ddca0f2",
    "name": "Lakeside house",
    "fence": "white",
    "layout": "front",
    "art": [
     "flower-cluster",
     "leafy-shrub",
     "wood-bench"
    ]
   },
   {
    "id": "hoshino-rp6-40357d9ac5655fad9434",
    "name": "Ranger home",
    "fence": "brown",
    "layout": "partial",
    "art": [
     "woodpile",
     "fern-cluster"
    ]
   }
  ],
  "parks": [
   {
    "id": "73066aae-5fdb-4f35-ac41-ec8cd5d6dc5e:green:0",
    "name": "Lakeside garden park",
    "rect": [
     29,
     24,
     42,
     29
    ],
    "art": [
     "wood-bench",
     "flower-cluster",
     "leafy-shrub"
    ]
   },
   {
    "id": "73066aae-5fdb-4f35-ac41-ec8cd5d6dc5e:green:1",
    "name": "West garden",
    "rect": [
     15,
     17,
     23,
     23
    ],
    "art": [
     "flower-cluster",
     "leafy-shrub"
    ]
   },
   {
    "id": "73066aae-5fdb-4f35-ac41-ec8cd5d6dc5e:green:2",
    "name": "North garden",
    "rect": [
     43,
     5,
     49,
     13
    ],
    "art": [
     "flower-planter",
     "flower-cluster"
    ]
   }
  ],
  "frontages": [
   {
    "id": "hoshino-rp6-c7001623d7a85a74b6c7",
    "name": "Lake station",
    "layout": "compact",
    "art": [
     "trail-sign",
     "wood-bench"
    ]
   }
  ]
 }
};
const SOFT=new Set(['grass','yard','sand','snow']),PAVED=new Set(['stone','plaza','wood']),DIR=[[0,-1],[1,0],[0,1],[-1,0]];
const key=(x,y)=>x+','+y,inside=(b,x,y)=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h;
const inRect=(r,x,y)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
const dist=(b,x,y)=>Math.max(b.x-x,0,x-b.x-b.w+1)+Math.max(b.y-y,0,y-b.y-b.h+1);
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
freeze(PLANS);
function compile(map,m,{surface,connectors,reservedCells=[]}={}){
 const p=PLANS[map];if(!p||m?.approvedLayout?.option!==p.option)return null;
 if(typeof surface?.localOverride!=='function'||!Array.isArray(connectors))throw Error('Live surface and connectors required');
 const buildings=m.places||[],byId=new Map(buildings.map(b=>[b.id,b]));
 if(buildings.filter(b=>b.type==='home').length!==p.homes.length||p.homes.some(h=>byId.get(h.id)?.type!=='home'||byId.get(h.id)?.name!==h.name)||p.frontages.some(h=>!byId.has(h.id)))throw Error('Settlement property inventory changed: '+p.name);
 const blocked=new Set(reservedCells.map(q=>typeof q==='string'?q:key(q.x,q.y)));
 const reserve=(o,r)=>{if(!Number.isInteger(o?.x)||!Number.isInteger(o?.y))return;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(Math.abs(dx)+Math.abs(dy)<=r)blocked.add(key(o.x+dx,o.y+dy));};
 for(const o of [...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])])reserve(o,2);
 for(const n of m.npcs||[])reserve(n.sceneDecoration,1);
 reserve(m.spawn,2);
 for(const c of connectors)if(c.placeId===map)for(const o of c.inside||[])reserve(o,2);
 for(const k of m.openingRecovery||[])blocked.add(k);
 const tile=(x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h?m.terrain[y*m.w+x]:null;
 const available=(x,y)=>{const k=key(x,y),t=tile(x,y);return x>=3&&y>=3&&x<m.w-3&&y<m.h-3&&!blocked.has(k)&&!m.restrictions?.[k]&&!m.elevation?.[k]&&!m.encounters?.[k]&&!m.encounterConfig?.[k]&&!surface.localOverride(map,x,y)&&!buildings.some(b=>b.type!=='landmark'&&inside(b,x,y))&&(SOFT.has(t)||PAVED.has(t));};
 const all=[...p.homes,...p.frontages],cells=new Map([...all,...p.parks].map(z=>[z.id,[]]));
 const doors=new Map(all.map(h=>{const b=byId.get(h.id);return [h.id,(m.interactive||[]).find(o=>o.type==='door'&&typeof o.destination==='string'&&(b.name==='Player home'?o.destination.startsWith('Starting home'):o.destination.toLowerCase().startsWith(b.name.toLowerCase()))&&o.x>=b.x&&o.x<b.x+b.w&&o.y>=b.y&&o.y<=b.y+b.h)]}));
 const street=new Set(['road','path','bridge','door','wood','stone','plaza','water']);
 for(let y=3;y<m.h-3;y++)for(let x=3;x<m.w-3;x++){
  if(!available(x,y))continue;
  const terrain=tile(x,y),soft=SOFT.has(terrain);
  const park=p.parks.find(z=>inRect(z.rect,x,y));
  if(park){const r=park.rect,edge=x===r[0]||x===r[2]||y===r[1]||y===r[3];if(soft||edge)cells.get(park.id).push({x,y,terrain,edge,fenceEligible:false});continue;}
  const ranked=all.map(h=>({h,b:byId.get(h.id),d:dist(byId.get(h.id),x,y)})).sort((a,b)=>a.d-b.d||a.h.id.localeCompare(b.h.id));
  const a=ranked[0];if(!a||a.d<1||a.d>(a.h.layout==='compact'?2:4)||ranked[1]?.d===a.d)continue;
  if(buildings.some(b=>b.id!==a.b.id&&b.type!=='landmark'&&dist(b,x,y)<=1))continue;
  const door=doors.get(a.h.id);if(door&&Math.abs(x-door.x)<=1&&y>=door.y)continue;
  if(!soft&&(a.h.layout!=='compact'||DIR.some(([dx,dy])=>['road','path','bridge','door'].includes(tile(x+dx,y+dy)))))continue;
  const side=x<a.b.x?'west':x>=a.b.x+a.b.w?'east':y<a.b.y?'north':'south';
  const fenceEligible=soft&&['brown','white'].includes(a.h.fence)&&!DIR.some(([dx,dy])=>street.has(tile(x+dx,y+dy)));
  cells.get(a.h.id).push({x,y,terrain,side,distance:a.d,fenceEligible});
 }
 const lot=h=>({...h,building:{x:byId.get(h.id).x,y:byId.get(h.id).y,w:byId.get(h.id).w,h:byId.get(h.id).h},cells:cells.get(h.id).sort((a,b)=>a.distance-b.distance||a.y-b.y||a.x-b.x)});
 const result={map,name:p.name,option:p.option,homes:p.homes.map(lot),frontages:p.frontages.map(lot),parks:p.parks.map(z=>({...z,cells:cells.get(z.id).sort((a,b)=>Number(b.edge)-Number(a.edge)||a.y-b.y||a.x-b.x)})),candidateCount:[...cells.values()].reduce((n,v)=>n+v.length,0)};
 result.deferred=[...result.homes,...result.frontages,...result.parks].filter(z=>!z.cells.length).map(z=>({id:z.id,name:z.name,reason:'no unreserved suitable cell'}));
 for(const h of result.homes)if(h.fence!=='none'&&!h.cells.some(q=>q.fenceEligible&&DIR.some(([dx,dy])=>h.cells.some(v=>v.fenceEligible&&v.x===q.x+dx&&v.y===q.y+dy))))result.deferred.push({id:h.id,name:h.name,reason:'no connected fence candidate pair'});
 return result;
}
const api=Object.freeze({plans:PLANS,compile});
if(typeof module==='object'&&module.exports)module.exports=api;
root.CRITTERS_SETTLEMENT_COMPOSITION=api;
})(typeof globalThis!=='undefined'?globalThis:this);
