export type WordCategory = 'animals' | 'fruit' | 'food' | 'body' | 'home' | 'family' | 'transport' | 'nature'

export type Word = Readonly<{ id: string; text: string; glyph: string; category: WordCategory }>

export const categories: ReadonlyArray<{ id: WordCategory; title: string; glyph: string; bg: string; ink: string }> = [
  { id: 'animals', title: 'Animals', glyph: '🐐', bg: '#F7C75D', ink: '#3B2A00' },
  { id: 'fruit', title: 'Fruit', glyph: '🥭', bg: '#F7A8C8', ink: '#4A0B2A' },
  { id: 'food', title: 'Food', glyph: '🥕', bg: '#86E0A8', ink: '#06371D' },
  { id: 'body', title: 'My body', glyph: '🖐️', bg: '#93C5FD', ink: '#0B2A57' },
  { id: 'home', title: 'At home', glyph: '🏠', bg: '#C4B5FD', ink: '#2A1465' },
  { id: 'family', title: 'My family', glyph: '👩', bg: '#FDBA74', ink: '#4A2300' },
  { id: 'transport', title: 'Going places', glyph: '🚕', bg: '#7DD3FC', ink: '#082F49' },
  { id: 'nature', title: 'Outside', glyph: '🌳', bg: '#BEF264', ink: '#1A2E05' },
]

const w = (category: WordCategory, glyph: string, text: string): Word => ({ id: text.toLowerCase().replace(/\s+/g, '-'), text, glyph, category })

// Everyday words from a child's world in Freetown: market food, taxis, farm animals, the family.
export const words: ReadonlyArray<Word> = [
  w('animals', '🐓', 'Hen'), w('animals', '🐐', 'Goat'), w('animals', '🐄', 'Cow'), w('animals', '🐒', 'Monkey'), w('animals', '🐕', 'Dog'), w('animals', '🐈', 'Cat'),
  w('animals', '🐟', 'Fish'), w('animals', '🐦', 'Bird'), w('animals', '🐘', 'Elephant'), w('animals', '🦁', 'Lion'), w('animals', '🐍', 'Snake'), w('animals', '🐸', 'Frog'),
  w('fruit', '🥭', 'Mango'), w('fruit', '🍌', 'Banana'), w('fruit', '🍍', 'Pineapple'), w('fruit', '🍊', 'Orange'), w('fruit', '🍎', 'Apple'), w('fruit', '🥥', 'Coconut'),
  w('fruit', '🍉', 'Watermelon'), w('fruit', '🍋', 'Lemon'),
  w('food', '🥕', 'Carrot'), w('food', '🌽', 'Corn'), w('food', '🥔', 'Potato'), w('food', '🍅', 'Tomato'), w('food', '🧅', 'Onion'), w('food', '🍚', 'Rice'),
  w('food', '🥚', 'Egg'), w('food', '🍞', 'Bread'),
  w('body', '👁️', 'Eye'), w('body', '👃', 'Nose'), w('body', '👂', 'Ear'), w('body', '👄', 'Mouth'), w('body', '🖐️', 'Hand'), w('body', '🦶', 'Foot'),
  w('body', '🦷', 'Tooth'), w('body', '👅', 'Tongue'),
  w('home', '🏠', 'House'), w('home', '🚪', 'Door'), w('home', '🛏️', 'Bed'), w('home', '🪑', 'Chair'), w('home', '🥄', 'Spoon'), w('home', '🪥', 'Toothbrush'),
  w('home', '👟', 'Shoe'), w('home', '📖', 'Book'), w('home', '⚽', 'Ball'),
  w('family', '👩', 'Mummy'), w('family', '👨', 'Daddy'), w('family', '👶', 'Baby'), w('family', '👵', 'Grandma'), w('family', '👴', 'Grandpa'),
  w('family', '👧', 'Sister'), w('family', '👦', 'Brother'),
  w('transport', '🚕', 'Taxi'), w('transport', '🚌', 'Bus'), w('transport', '🚗', 'Car'), w('transport', '🚲', 'Bicycle'), w('transport', '🏍️', 'Motorbike'),
  w('transport', '⛵', 'Boat'), w('transport', '✈️', 'Plane'), w('transport', '🛺', 'Tuk tuk'),
  w('nature', '☀️', 'Sun'), w('nature', '🌙', 'Moon'), w('nature', '⭐', 'Star'), w('nature', '🌧️', 'Rain'), w('nature', '🌳', 'Tree'), w('nature', '🌺', 'Flower'),
  w('nature', '🌊', 'Sea'), w('nature', '🏖️', 'Beach'),
]

export const wordById = (id: string): Word | undefined => words.find((x) => x.id === id)
export const wordsIn = (category: WordCategory): ReadonlyArray<Word> => words.filter((x) => x.category === category)
