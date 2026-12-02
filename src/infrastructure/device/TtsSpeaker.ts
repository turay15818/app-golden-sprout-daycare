import { NativeModules, Platform } from 'react-native'
import type { Speaker, SpeakOptions } from '../../domain/learning/Speech'

type TtsLike = {
  speak: (text: string) => unknown
  stop: () => Promise<boolean> | unknown
  setDefaultRate: (rate: number, skipTransform?: boolean) => Promise<unknown>
  setDefaultPitch: (pitch: number) => Promise<unknown>
  setDefaultLanguage: (lang: string) => Promise<unknown>
  setIgnoreSilentSwitch: (mode: 'ignore') => Promise<unknown>
  setDucking: (on: boolean) => Promise<unknown>
}

// The phone's own voice (AVSpeechSynthesizer on iPhone, Android TextToSpeech). It never throws:
// if the native module is missing or a voice is not installed, the app stays silent and keeps working.
export class TtsSpeaker implements Speaker {
  private tts: TtsLike | null = null
  private ready: Promise<void> | null = null
  private rate = -1

  private init(): Promise<void> {
    if (this.ready) return this.ready
    this.ready = (async () => {
      try {
        if (!NativeModules.TextToSpeech) return
        const mod = (await import('react-native-tts')) as unknown as { default: TtsLike }
        const t = mod.default
        await t.setDefaultLanguage('en-GB').catch(() => undefined)
        await t.setDefaultPitch(1.15).catch(() => undefined)
        if (Platform.OS === 'ios') await t.setIgnoreSilentSwitch('ignore').catch(() => undefined) // so it still speaks with the ringer switch off
        await t.setDucking(true).catch(() => undefined)
        this.tts = t
      } catch { this.tts = null }
    })()
    return this.ready
  }

  speak(text: string, options?: SpeakOptions) {
    void this.init().then(async () => {
      const t = this.tts
      if (!t) return
      try {
        // Slower than an adult voice by default, slower again on request. 0.5 is the platform default on both iOS and Android.
        const rate = options?.slow ? 0.3 : 0.42
        if (rate !== this.rate) { await t.setDefaultRate(rate, true).catch(() => undefined); this.rate = rate }
        t.speak(text)
      } catch { /* silence */ }
    })
  }

  stop() { try { void this.tts?.stop() } catch { /* nothing to stop */ } }
}
