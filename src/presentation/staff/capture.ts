import { launchCamera, launchImageLibrary } from 'react-native-image-picker'
import type { PhotoFile } from '../../domain/school/School'

/** Opens the camera or the photo library and gives back one picture, or null when the person backs out. Errors carry words a person can act on. */
export async function takePhoto(from: 'camera' | 'library'): Promise<PhotoFile | null> {
  const r = await (from === 'camera' ? launchCamera : launchImageLibrary)({ mediaType: 'photo', quality: 0.8, maxWidth: 1600, maxHeight: 1600, selectionLimit: 1, saveToPhotos: false })
  if (r.didCancel) return null
  if (r.errorCode === 'permission') throw new Error('Allow the camera or photos for Golden Sprout in your phone settings, then try again.')
  if (r.errorCode) throw new Error(r.errorMessage || 'The camera could not open.')
  const a = r.assets?.[0]
  return a?.uri ? { uri: a.uri, type: a.type ?? 'image/jpeg', name: a.fileName ?? 'photo.jpg' } : null
}
