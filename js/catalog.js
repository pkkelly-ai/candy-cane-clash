export const CATEGORIES = [
  { id: 'flavor', label: 'Stripes', icon: '🎨' },
  { id: 'hat', label: 'Hats', icon: '👑' },
  { id: 'face', label: 'Face', icon: '😎' },
  { id: 'outfit', label: 'Outfit', icon: '🦸' },
  { id: 'prop', label: 'Prop', icon: '🎸' },
  { id: 'shoes', label: 'Shoes', icon: '👟' },
];

export const CATALOG = {
  flavor: [
    { id: 'peppermint', name: 'Classic Mint', icon: '🍬', base: '#FFFDF8', stripe: '#E6263F', stripe2: '#E6263F', quip: 'Classic peppermint! Fresh and dangerous.' },
    { id: 'spearmint', name: 'Spearmint', icon: '🌿', base: '#FFFDF8', stripe: '#18B89A', stripe2: '#0F8E77', quip: 'Double minty! I smell like victory.' },
    { id: 'rainbow', name: 'Disco Rainbow', icon: '🌈', base: '#FFFDF8', stripe: 'rainbow', stripe2: '#FF4D8D', quip: 'Behold the disco sugar prism!' },
    { id: 'sourlime', name: 'Nuclear Lime', icon: '☢️', base: '#F4FF9B', stripe: '#38CC28', stripe2: '#FF4D8D', quip: 'WARNING: 400% sour pucker power!' },
    { id: 'galaxy', name: 'Cosmic Swirl', icon: '🌌', base: '#2D1B69', stripe: '#FF4D8D', stripe2: '#4CE0FF', quip: 'I was forged in the Milky Way candy aisle!' },
    { id: 'gold', name: '24K Trophy', icon: '🏆', base: '#FFE680', stripe: '#F59F00', stripe2: '#FFF6CC', quip: 'Pure solid butterscotch gold. Do not bite.' },
    { id: 'chocomint', name: 'Choco Mint', icon: '🍫', base: '#6B3A26', stripe: '#48E5C2', stripe2: '#FFF2DC', quip: 'Dessert AND toothpaste in one stylish hook!' },
    { id: 'cotton', name: 'Cotton Candy', icon: '☁️', base: '#FFE3F1', stripe: '#49B6FF', stripe2: '#FF5FA2', quip: 'Fluffy, chaotic, and dangerously sticky!' },
  ],
  hat: [
    { id: 'none', name: 'Bare Hook', icon: '✨', quip: 'Letting the curve breathe!' },
    { id: 'crown', name: 'Royal Crown', icon: '👑', quip: 'Bow down to His Minty Majesty!' },
    { id: 'propeller', name: 'Propeller Cap', icon: '🧢', quip: 'Spinning up! Ready for takeoff!' },
    { id: 'wizard', name: 'Wizard Hat', icon: '🧙', quip: 'Abraca-peppermint! Your turn disappears!' },
    { id: 'pirate', name: 'Pirate Hat', icon: '🏴‍☠️', quip: 'Arrr! Hand over yer marshmallows!' },
    { id: 'chef', name: 'Chef Toque', icon: '👨‍🍳', quip: 'Today on the menu: YOU losing at Tic-Tac-Toe!' },
    { id: 'cowboy', name: 'Cowboy Hat', icon: '🤠', quip: 'This candy jar ain’t big enough for the two of us.' },
    { id: 'duck', name: 'Rubber Duck', icon: '🦆', quip: 'Quack! This is my tactical advisor.' },
    { id: 'astro', name: 'Space Helmet', icon: '👩‍🚀', quip: 'One small hop for cane, one giant leap for sugar.' },
    { id: 'dino', name: 'Dino Spikes', icon: '🦖', quip: 'ROAR! Fear the Peppermintosaurus Rex!' },
  ],
  face: [
    { id: 'googly', name: 'Googly Chaos', icon: '🤪', quip: 'My eyeballs have independent thought!' },
    { id: 'shades', name: 'Cool Shades', icon: '😎', quip: 'Too cool to melt in hot cocoa.' },
    { id: 'kawaii', name: 'Sparkle Cute', icon: '🥺', quip: 'Who, little ol’ me? *plots your doom*' },
    { id: 'grumpy', name: 'Grumpy Boss', icon: '😠', quip: 'No smiling until I win three games!' },
    { id: 'mustache', name: 'Fancy Stache', icon: '🧐', quip: 'Bonjour! Monsieur Peppermint at your service.' },
    { id: 'laser', name: 'Laser Visor', icon: '🤖', quip: 'SCANNING HUMAN... 99% SILLY DETECTED.' },
    { id: 'hearts', name: 'Heart Eyes', icon: '😍', quip: 'Ooh, I LOVE winning!' },
    { id: 'hypno', name: 'Hypno Swirl', icon: '🌀', quip: 'You are getting sleepy... let me win...' },
  ],
  outfit: [
    { id: 'none', name: 'Au Naturel', icon: '🍬', quip: 'Stripes are already high fashion!' },
    { id: 'cape', name: 'Super Cape', icon: '🦸', quip: 'Up, up, and minty-way!' },
    { id: 'tux', name: 'Fancy Bowtie', icon: '🎀', quip: 'Dressed for a black-tie snowball fight.' },
    { id: 'tutu', name: 'Star Tutu', icon: '🩰', quip: 'Twirl power increased by 900%!' },
    { id: 'jetpack', name: 'Jetpack', icon: '🚀', quip: 'Warning: marshmallow exhaust is hot!' },
    { id: 'scarf', name: 'Ninja Scarf', icon: '🥷', quip: 'Silent as a snowflake. Sticky as taffy.' },
    { id: 'sweater', name: 'Cozy Sweater', icon: '🧶', quip: 'Grandma knitted this out of licorice!' },
    { id: 'lei', name: 'Beach Lei', icon: '🌺', quip: 'Aloha! Vacation cane reporting for duty!' },
  ],
  prop: [
    { id: 'none', name: 'Empty Hands', icon: '🙌', quip: 'Look ma, no props!' },
    { id: 'hammer', name: 'Mallow Hammer', icon: '🔨', quip: 'BONK! Fluffy on the outside, mighty inside!' },
    { id: 'wand', name: 'Star Wand', icon: '🪄', quip: 'Bibbidi-bobbidi-BONK!' },
    { id: 'guitar', name: 'Rock Guitar', icon: '🎸', quip: 'SHRED ALERT! Sweet solo incoming!' },
    { id: 'chicken', name: 'Rubber Chicken', icon: '🐔', quip: 'BAWK! My ultimate secret weapon!' },
    { id: 'sword', name: 'Candy Sword', icon: '⚔️', quip: 'En garde, marshmallow knight!' },
    { id: 'foam', name: '#1 Foam Hand', icon: '☝️', quip: 'Spoiler alert: I am number one!' },
    { id: 'plunger', name: 'Mega Plunger', icon: '🪠', quip: 'Nobody expects the tactical plunger!' },
  ],
  shoes: [
    { id: 'sneakers', name: 'Red Kicks', icon: '👟', quip: 'Maximum bounce for maximum chaos!' },
    { id: 'skates', name: 'Roller Skates', icon: '🛼', quip: 'Whoa—WHOA—I got this! *wobbles*' },
    { id: 'bunny', name: 'Bunny Slippers', icon: '🐰', quip: 'Cozy feet, fierce competitor!' },
    { id: 'boots', name: 'Cowboy Boots', icon: '🥾', quip: 'Yeehaw! Check out these spurs!' },
    { id: 'rockets', name: 'Rocket Boots', icon: '🔥', quip: 'Three, two, one... SUGAR BLAST!' },
    { id: 'none', name: 'Classic Tip', icon: '🍭', quip: 'Balanced on one peppermint point!' },
  ],
};

const NAME_FIRST = [
  'Sir', 'Captain', 'Professor', 'Baron', 'DJ', 'Agent', 'Queen', 'Doctor',
  'Admiral', 'Chef', 'Count', 'Turbo', 'Mega', 'Señor', 'Princess', 'Sheriff',
];

const NAME_SECOND = [
  'Minty-Hooks', 'Licks-a-Lot', 'Crunchwrap', 'Sugar-Crash', 'Pepperpants',
  'Swirlbeard', 'Wobblecane', 'Frostbyte', 'Sticky-Fingers', 'Bonkmeister',
  'Jingle-Zap', 'Taffy-Toes', 'Gumdrop', 'Fizzbang', 'Snickerdoodle', 'Zing',
];

export const POKE_QUIPS = [
  'Hey! Watch the stripes, they are freshly painted!',
  'Hehehe! Stop tickling my peppermint ribs!',
  'I am 98% sugar and 2% pure unfiltered chaos!',
  'Careful! If you poke me too fast I turn into a whirlwind!',
  'Is my hat straight? BE HONEST!',
  'Challenge me to Tic-Tac-Toe, I dare you!',
  'Fun fact: I have never lost a staring contest.',
  'Boing! Do that again!',
  'I smell cookies. Did you bring cookies?',
  'Careful, I am extra sticky today!',
  'Beep boop! Just kidding, I am pure candy!',
  'You call that a poke? My grandma pokes harder!',
];

export const ARCADE_TAUNTS = [
  '"Pick any game, human. My stripes are undefeated."',
  '"I stretched my hook for 4 whole seconds. I am READY."',
  '"Warning: losing to a candy cane causes instant giggles."',
  '"My secret strategy? Pure sugar and wild guesses!"',
  '"Tic-Tac-Toe, snowballs, dancing... I dominate them ALL!"',
];

export function randomName() {
  const a = NAME_FIRST[Math.floor(Math.random() * NAME_FIRST.length)];
  const b = NAME_SECOND[Math.floor(Math.random() * NAME_SECOND.length)];
  return `${a} ${b}`;
}

export function defaultCane(slotIndex = 0) {
  const presets = [
    {
      name: 'Sir Minty-Hooks',
      flavor: 'peppermint',
      hat: 'crown',
      face: 'googly',
      outfit: 'cape',
      prop: 'hammer',
      shoes: 'sneakers',
    },
    {
      name: 'DJ Frostbyte',
      flavor: 'rainbow',
      hat: 'propeller',
      face: 'shades',
      outfit: 'jetpack',
      prop: 'guitar',
      shoes: 'skates',
    },
    {
      name: 'Captain Gumdrop',
      flavor: 'galaxy',
      hat: 'pirate',
      face: 'mustache',
      outfit: 'scarf',
      prop: 'chicken',
      shoes: 'boots',
    },
    {
      name: 'Princess Fizzbang',
      flavor: 'cotton',
      hat: 'wizard',
      face: 'kawaii',
      outfit: 'tutu',
      prop: 'wand',
      shoes: 'bunny',
    },
  ];
  return { ...presets[slotIndex % presets.length] };
}

export function randomCane(keepName = false, currentName = '') {
  const pick = (cat) => {
    const arr = CATALOG[cat];
    return arr[Math.floor(Math.random() * arr.length)].id;
  };
  return {
    name: keepName && currentName ? currentName : randomName(),
    flavor: pick('flavor'),
    hat: pick('hat'),
    face: pick('face'),
    outfit: pick('outfit'),
    prop: pick('prop'),
    shoes: pick('shoes'),
  };
}

export function findItem(category, id) {
  return CATALOG[category]?.find((item) => item.id === id) || CATALOG[category]?.[0];
}
