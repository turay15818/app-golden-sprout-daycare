import type { LearningRepository, WeeklyTheme } from '../../domain/learning/Learning'

// The nursery will publish a theme each week from the office. Until that exists, four themes rotate by week number.
const themes: ReadonlyArray<WeeklyTheme> = [
  {
    id: 'farm', title: 'Animals around us', glyph: '🐓', blurb: 'The room is learning animal names and the sounds they make, and moving like each one.',
    words: ['hen', 'goat', 'cow', 'monkey'],
    activities: [
      { id: 'farm-sounds', title: 'Animal sound walk', minutes: 10, materials: 'Nothing', how: 'On your next walk, point out every animal you see or hear. Let your child copy the sound and the way it moves.', area: 'language' },
      { id: 'farm-hop', title: 'Hop like a hen', minutes: 5, materials: 'A clear floor', how: 'Take turns choosing an animal. Everyone moves like it until you say "freeze".', area: 'movement' },
      { id: 'farm-draw', title: 'Draw the family pet', minutes: 10, materials: 'Paper and a crayon or a stick in the sand', how: 'Ask what colour it is, how many legs it has, and what it likes to eat.', area: 'creative' },
    ],
  },
  {
    id: 'fruit', title: 'Fruit and colours', glyph: '🥭', blurb: 'We are sorting fruit by colour and size, and tasting new things at snack time.',
    words: ['mango', 'banana', 'orange', 'pineapple'],
    activities: [
      { id: 'fruit-sort', title: 'Colour sorting at market', minutes: 10, materials: 'Whatever is in the kitchen', how: 'Put fruit and vegetables into piles by colour. Count each pile together.', area: 'thinking' },
      { id: 'fruit-wash', title: 'Wash and help', minutes: 10, materials: 'A bowl of water and fruit', how: 'Let your child wash the fruit and carry it to the table. Name each one as you go.', area: 'selfCare' },
      { id: 'fruit-taste', title: 'Taste and tell', minutes: 5, materials: 'Two fruits', how: 'Ask: sweet or sour? Soft or hard? Let them choose the word.', area: 'language' },
    ],
  },
  {
    id: 'shapes', title: 'Shapes everywhere', glyph: '🔺', blurb: 'We are finding circles, squares and triangles in the room, in the yard and in what we eat.',
    words: ['circle', 'square', 'triangle', 'star'],
    activities: [
      { id: 'shapes-hunt', title: 'Shape hunt at home', minutes: 10, materials: 'Nothing', how: 'Find three round things and three square things. A plate, a door, a window.', area: 'thinking' },
      { id: 'shapes-trace', title: 'Draw in the sand', minutes: 10, materials: 'A stick and sand or flour on a tray', how: 'Draw a circle and let your child copy it. Then a line, then a square.', area: 'creative' },
      { id: 'shapes-stack', title: 'Build a tower', minutes: 10, materials: 'Tins, boxes or blocks', how: 'Build as tall as you can. Count each one as it goes on.', area: 'movement' },
    ],
  },
  {
    id: 'family', title: 'Me and my family', glyph: '🏡', blurb: 'We are talking about who lives at home, what we do together, and how we feel.',
    words: ['mum', 'dad', 'sister', 'brother'],
    activities: [
      { id: 'family-names', title: 'Who is who', minutes: 5, materials: 'Photos if you have them', how: 'Point to each person and say their name. Let your child tell you one thing they like doing with them.', area: 'language' },
      { id: 'family-feel', title: 'Feelings faces', minutes: 5, materials: 'Nothing', how: 'Make a happy, sad, sleepy and surprised face. Take turns guessing.', area: 'social' },
      { id: 'family-chore', title: 'My little job', minutes: 10, materials: 'Something safe to carry', how: 'Give a small job: carry the cups, match the shoes. Thank them by name.', area: 'selfCare' },
    ],
  },
]

const weekNumber = (d: Date) => { const start = new Date(d.getFullYear(), 0, 1); return Math.floor((d.getTime() - start.getTime()) / (7 * 86_400_000)) }

export class InMemoryLearningRepository implements LearningRepository {
  async theme(_stage: 'infants' | 'toddlers' | 'preschool', now: Date) { return themes[weekNumber(now) % themes.length] as WeeklyTheme }
}
