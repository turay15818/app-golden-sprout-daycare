import { numberInWords } from '../billing/Words'
import { pick, type Rng } from './Random'

export type SpeakOptions = Readonly<{ slow?: boolean }>

// Port for the phone's voice. Implementations must never throw: a missing voice just means silence.
export interface Speaker {
  speak(text: string, options?: SpeakOptions): void
  stop(): void
}

const PRAISE = ['Well done', 'Brilliant', 'Super', 'Fantastic', 'Great job', 'Hooray']
const TRY_AGAIN = ['Try again', 'Have another go', 'Nearly. Try again', 'Look carefully. Try again']

export const praise = (name: string, rng: Rng) => `${pick(PRAISE, rng)}, ${name}!`
export const tryAgain = (rng: Rng) => pick(TRY_AGAIN, rng)
export const welcome = (name: string) => `Hi ${name}! What shall we play?`

// "one, two, three": the commas give a short pause between numbers when spoken.
export const countAloud = (n: number) => Array.from({ length: n }, (_, i) => numberInWords(i + 1)).join(', ')

export const capitalise = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s)
