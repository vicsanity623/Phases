// ===== WILDCAMP CONFIG — tweak freely =====
export const CONFIG={
 seed:7, size:80, tile:40,            // world seed, tiles per side, px per tile
 dayLength:300, startHour:7,          // real seconds per 24h day
 sleepSpeed:40, walkSpeed:150,
 autosaveSec:120, saveKey:'wildcamp-save-v1',
 decay:{food:.12,water:.2},           // per game-second
 temp:{base:14,amp:11},               // day/night °C swing (min ~3 at 03:00, max ~25 at 15:00)
 warm:{comfortTemp:14,coldRate:.05,recover:.8,fire:16,shelter:9,cloak:7,fireRadius:4,shelterRadius:3},
 hpDrain:2, hpRegen:.6,
 fireWood:90, fireMax:300, waterDur:90, bucketCap:10, drinkAmt:35,
 eat:{berries:10,grain:14},
 regrow:{tree:240,boulder:300,pebble:120,grass:90,bush:60},
 zoom:{min:.7,max:2.4,start:1.5},
};
export const ITEMS={wood:['Wood','🪵'],stone:['Stone','🪨'],fiber:['Fiber','🌿'],berries:['Berries','🫐'],grain:['Grain','🌾'],water:['Water','💧'],
 sd_berry:['Berry seed','🫘'],sd_wheat:['Wheat seed','🌱'],sd_flax:['Flax seed','🌼'],
 axe:['Axe','🪓',1],pickaxe:['Pickaxe','⛏️',1],shovel:['Shovel','🥄',1],bucket:['Bucket','🪣',1],cloak:['Fiber cloak','🧥',1]};
export const RECIPES=[
 {id:'axe',kind:'tool',desc:'Chop trees much faster',cost:{wood:2,stone:2,fiber:2}},
 {id:'pickaxe',kind:'tool',desc:'Break boulders for stone',cost:{wood:2,stone:3,fiber:2}},
 {id:'shovel',kind:'tool',desc:'Required to dig crop plots',cost:{wood:2,stone:1,fiber:2}},
 {id:'bucket',kind:'tool',desc:'Carry water to your crops',cost:{wood:3,fiber:2}},
 {id:'cloak',kind:'tool',desc:'+warmth in the cold',cost:{fiber:8}},
 {id:'plot',kind:'build',name:'Crop plot',icon:'🟫',desc:'Plant seeds, then water',cost:{wood:2},need:'shovel'},
 {id:'fire',kind:'build',name:'Campfire',icon:'🔥',desc:'Warmth + light. Feed it wood',cost:{wood:4,stone:3}},
 {id:'shelter',kind:'build',name:'Shelter',icon:'⛺',desc:'Stay close for warmth',cost:{wood:10,fiber:6}},
 {id:'bed',kind:'build',name:'Fiber bed',icon:'🛏️',desc:'Sleep through the night',cost:{fiber:10,wood:2}},
];
export const CROPS={sd_berry:{kind:'berry',name:'Berries',grow:100,yield:{berries:[3,5]}},sd_wheat:{kind:'wheat',name:'Wheat',grow:130,yield:{grain:[2,4]}},sd_flax:{kind:'flax',name:'Flax',grow:80,yield:{fiber:[3,5]}}};
export const SKILLS={woodcut:['Woodcutting','🪓'],mining:['Mining','⛏️'],forage:['Foraging','🧺'],farming:['Farming','🌱'],crafting:['Crafting','🔨'],survival:['Survival','⛺']};
