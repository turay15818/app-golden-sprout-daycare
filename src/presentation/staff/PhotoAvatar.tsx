import React, { useEffect, useState } from 'react'
import { Image } from 'react-native'
import type { PhotoSource } from '../../domain/school/School'
import { useApp } from '../state/AppState'
import { Avatar } from '../ui/Avatar'

type Tone = 'brandTint' | 'sunSoft' | 'berrySoft' | 'leafSoft'
/** The child's own picture when they have one, their initials when not (or while it loads, or when it cannot be fetched). `bust` forces a reload after a new photo. */
export function PhotoAvatar({ childId, photoId, label, size = 48, tone, bust }: { childId: string; photoId: string | null; label: string; size?: number; tone?: Tone; bust?: number }) {
  const { container } = useApp()
  const [src, setSrc] = useState<PhotoSource | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    setFailed(false)
    if (!photoId) { setSrc(null); return }
    container.school.photoSource(childId, photoId).then((s) => { if (live) setSrc(s) }).catch(() => { if (live) setSrc(null) })
    return () => { live = false }
  }, [container, childId, photoId, bust])
  if (!src || failed) return <Avatar label={label} size={size} tone={tone} />
  return <Image accessibilityIgnoresInvertColors source={{ uri: `${src.uri}${bust ? `?v=${bust}` : ''}`, headers: src.headers }} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: size / 2 }} />
}
