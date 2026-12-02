import AsyncStorage from '@react-native-async-storage/async-storage'
import { defaultPrefs, type NotificationPrefs, type NotificationPrefsStore } from '../../domain/notifications/NotificationPrefs'

const KEY = 'notifications.prefs.v1'

export class AsyncStorageNotificationPrefsStore implements NotificationPrefsStore {
  async load(): Promise<NotificationPrefs> {
    try { const raw = await AsyncStorage.getItem(KEY); return raw ? { ...defaultPrefs, ...(JSON.parse(raw) as Partial<NotificationPrefs>), safety: true } : defaultPrefs } catch { return defaultPrefs }
  }
  async save(p: NotificationPrefs) { await AsyncStorage.setItem(KEY, JSON.stringify(p)) }
}
