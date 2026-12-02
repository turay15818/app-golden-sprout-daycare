import type { GameId } from '../../domain/learning/Learning'

// Playful, fixed colours for the game tiles. Kid Mode keeps these in light and dark so each game is recognised by colour.
export const gameLook: Record<GameId, { glyph: string; bg: string; ink: string }> = {
  listen: { glyph: '👂', bg: '#FDBA74', ink: '#4A2300' },
  counting: { glyph: '🥭', bg: '#F7C75D', ink: '#3B2A00' },
  colours: { glyph: '🎨', bg: '#F7A8C8', ink: '#4A0B2A' },
  shapes: { glyph: '🔺', bg: '#C4B5FD', ink: '#2A1465' },
  letters: { glyph: '🅰️', bg: '#93C5FD', ink: '#0B2A57' },
  memory: { glyph: '🃏', bg: '#86E0A8', ink: '#06371D' },
}
