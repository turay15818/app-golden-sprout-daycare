// Remembers that this phone has seen the welcome tour, so it shows once.
export interface OnboardingStore {
  hasSeen(): Promise<boolean>
  markSeen(): Promise<void>
}
