import AsyncStorage from '@react-native-async-storage/async-storage'
import type { OnboardingStore } from '../../domain/shared/OnboardingStore'

const KEY = 'onboarding.seen.v1'

export class AsyncStorageOnboardingStore implements OnboardingStore {
  async hasSeen() { try { return (await AsyncStorage.getItem(KEY)) === '1' } catch { return false } }
  async markSeen() { try { await AsyncStorage.setItem(KEY, '1') } catch { /* showing the tour twice is harmless */ } }
}
