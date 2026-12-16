// ===== WILDCAMP CONFIG — tweak freely =====
const CONFIG={
 seed:7, size:80, tile:40,            // world seed, tiles per side, px per tile
 dayLength:300, startHour:7,          // real seconds per 24h day
 sleepSpeed:40, walkSpeed:150,
 autosaveSec:120, saveKey:'wildcamp-save-v1',
 decay:{food:.12,water:.2},           // per game-second
 temp:{base:14,amp:11},               // day/night °C swing (min ~3 at 03:00, max ~25 at 15:00)
 warm:{comfortTemp:14,coldRate:.05,recover:.8,fire:16,shelter:9,cloak:7,fireRadius:4,shelterRadius:3,coat:14,cabin:18},
 hpDrain:2, hpRegen:.6,
 fireWood:90, fireMax:300, waterDur:90, bucketCap:10, drinkAmt:35,
 eat:{berries:10,grain:14,fish:6,jam:32,bread:42,grilled:40,stew:60,honey:22},eatWarm:{bread:10,grilled:8,stew:25,honey:6},
 regrow:{tree:240,boulder:300,pebble:120,grass:90,bush:60},
 zoom:{min:.7,max:2.4,start:1.5},
 campScore:{plot:1,fence:.5,lantern:3,bed:4,fire:4,shelter:6,well:6,furnace:6,cabin:15,sprinkler:5,hive:4},campLevels:[0,8,20,40,70,110],
};
const ITEMS={wood:['Wood','🪵'],stone:['Stone','🪨'],fiber:['Fiber','🌿'],berries:['Berries','🫐'],grain:['Grain','🌾'],water:['Water','💧'],
 sd_berry:['Berry seed','🫘'],sd_wheat:['Wheat seed','🌱'],sd_flax:['Flax seed','🌼'],
 axe:['Axe','🪓',1],pickaxe:['Pickaxe','⛏️',1],shovel:['Shovel','🥄',1],bucket:['Bucket','🪣',1],cloak:['Fiber cloak','🧥',1],
 ore:['Iron ore','🟤'],ingot:['Iron ingot','🔩'],fish:['Fish','🐟'],rod:['Fishing rod','🎣',1],
 iron_axe:['Iron axe','🪓',1],iron_pickaxe:['Iron pickaxe','⛏️',1],iron_shovel:['Iron shovel','🥄',1],coat:['Warm coat','🥼',1],
 jam:['Berry jam','🫙'],honey:['Honey','🍯'],bread:['Bread','🍞'],grilled:['Grilled fish','🍢'],stew:['Hearty stew','🍲']};
const RECIPES=[
 {id:'axe',kind:'tool',desc:'Chop trees much faster',cost:{wood:2,stone:2,fiber:2}},
 {id:'pickaxe',kind:'tool',desc:'Break boulders for stone',cost:{wood:2,stone:3,fiber:2}},
 {id:'shovel',kind:'tool',desc:'Required to dig crop plots',cost:{wood:2,stone:1,fiber:2}},
 {id:'bucket',kind:'tool',desc:'Carry water to your crops',cost:{wood:3,fiber:2}},
 {id:'cloak',kind:'tool',desc:'+warmth in the cold',cost:{fiber:8}},
 {id:'rod',kind:'tool',desc:'Equip in Bag, then tap water to fish',cost:{wood:2,fiber:4}},
 {id:'iron_axe',kind:'tool',desc:'Chops far faster, more wood',cost:{wood:2,ingot:3,fiber:2},req:['crafting',3]},
 {id:'iron_pickaxe',kind:'tool',desc:'Mines far faster, more stone',cost:{wood:2,ingot:3,fiber:2},req:['crafting',3]},
 {id:'iron_shovel',kind:'tool',desc:'Crops grow faster, bigger harvests',cost:{wood:2,ingot:2,fiber:2},req:['crafting',3]},
 {id:'coat',kind:'tool',desc:'Much warmer than the cloak',cost:{fiber:12,ingot:1},req:['crafting',4]},
 {id:'jam',kind:'cook',desc:'Restores lots of food',cost:{berries:4}},
 {id:'bread',kind:'cook',desc:'Filling and warming',cost:{grain:3}},
 {id:'grilled',kind:'cook',desc:'Hearty and warming',cost:{fish:1}},
 {id:'stew',kind:'cook',desc:'Best meal: food + warmth',cost:{berries:2,grain:2,fish:1}},
 {id:'plot',kind:'build',name:'Crop plot',icon:'🟫',desc:'Plant seeds, then water',cost:{wood:2},need:'shovel'},
 {id:'fire',kind:'build',name:'Campfire',icon:'🔥',desc:'Warmth + light. Feed it wood',cost:{wood:4,stone:3}},
 {id:'shelter',kind:'build',name:'Shelter',icon:'⛺',desc:'Stay close for warmth',cost:{wood:10,fiber:6}},
 {id:'bed',kind:'build',name:'Fiber bed',icon:'🛏️',desc:'Sleep through the night',cost:{fiber:10,wood:2}},
 {id:'furnace',kind:'build',name:'Furnace',icon:'🏭',desc:'Tap with 2 ore + 1 wood to smelt an ingot',cost:{stone:12,wood:4},req:['crafting',2]},
 {id:'well',kind:'build',name:'Well',icon:'⛲',desc:'Water at camp, no trips to the shore',cost:{stone:10,wood:4,fiber:4},req:['crafting',3]},
 {id:'cabin',kind:'build',name:'Cabin',icon:'🏠',desc:'Very warm, and you can sleep inside',cost:{wood:24,stone:14,ingot:2},req:['crafting',5]},
 {id:'fence',kind:'build',name:'Fence',icon:'🪵',desc:'Links to neighbours — tap tiles to build a line',cost:{wood:2},req:['crafting',2]},
 {id:'lantern',kind:'build',name:'Lantern',icon:'🏮',desc:'Lights up the night',cost:{wood:2,ingot:1,fiber:2},req:['crafting',4]},
 {id:'sprinkler',kind:'build',name:'Sprinkler',icon:'💦',desc:'Auto-waters plots within 2 tiles',cost:{ingot:2,stone:4,wood:2},req:['crafting',4]},
 {id:'hive',kind:'build',name:'Beehive',icon:'🐝',desc:'Makes honey over time — tap to collect',cost:{wood:6,fiber:4},req:['forage',3]},
];
const CROPS={sd_berry:{kind:'berry',name:'Berries',grow:100,yield:{berries:[3,5]}},sd_wheat:{kind:'wheat',name:'Wheat',grow:130,yield:{grain:[2,4]}},sd_flax:{kind:'flax',name:'Flax',grow:80,yield:{fiber:[3,5]}}};
const SKILLS={woodcut:['Woodcutting','🪓'],mining:['Mining','⛏️'],forage:['Foraging','🧺'],farming:['Farming','🌱'],crafting:['Crafting','🔨'],survival:['Survival','⛺'],fishing:['Fishing','🎣']};

const C=CONFIG;

const QUESTS=[
 {id:'q1',n:'Light the way',d:'Build a campfire',c:'b_fire',t:1,r:{items:{wood:6}}},
 {id:'q2',n:'A roof overhead',d:'Build a shelter',c:'b_shelter',t:1,r:{items:{fiber:8}}},
 {id:'q3',n:'Kitchen garden',d:'Harvest crops',c:'harv',t:8,r:{items:{sd_berry:3,sd_wheat:3,sd_flax:3}}},
 {id:'q4',n:'Three days strong',d:'Survive 3 days',c:'day',t:3,r:{xp:['survival',60]}},
 {id:'q5',n:'Ore hunter',d:'Mine iron ore (needs Mining 3)',c:'ore',t:6,r:{items:{stone:10}}},
 {id:'q6',n:'Iron age',d:'Smelt ingots in a furnace',c:'ingot',t:3,r:{items:{ingot:2}}},
 {id:'q7',n:'Angler',d:'Catch fish with a rod',c:'fish',t:5,r:{xp:['fishing',80]}},
 {id:'q8',n:'Camp chef',d:'Cook meals at a fire',c:'cooked',t:5,r:{items:{berries:6,grain:4}}},
 {id:'q9',n:'Home sweet home',d:'Build a cabin (Crafting 5)',c:'b_cabin',t:1,r:{items:{ingot:3},xp:['survival',120]}},
 {id:'q10',n:'Ten days on the island',d:'Survive 10 days',c:'day',t:10,r:{items:{ingot:4}}},
 {id:'q11',n:'Master of one',d:'Reach level 8 in any skill',c:'lvl',t:8,r:{xp:['survival',250]}},
 {id:'q12',n:'Fortify camp',d:'Build fence pieces',c:'b_fence',t:12,r:{items:{wood:10}}},
 {id:'q13',n:'Green machine',d:'Build a sprinkler',c:'b_sprinkler',t:1,r:{items:{ingot:1},xp:['farming',80]}},
 {id:'q14',n:'Honey collector',d:'Collect honey from hives',c:'honey',t:10,r:{xp:['forage',100]}},
 {id:'q15',n:'Established camp',d:'Reach camp level 4',c:'camp',t:4,r:{items:{ingot:3}}},
];
