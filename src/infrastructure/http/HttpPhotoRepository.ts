import type { Photo, PhotoRepository } from '../../domain/media/Photo'
import { asId, type ChildId, type PhotoId, type StaffId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'

type Row = { id: string; caption: string | null; takenAt: string; thumbUrl: string; fullUrl: string }

/** The child's photos the nursery holds. Each link is signed by the server for ten minutes, so the image loads with no sign-in header. */
export class HttpPhotoRepository implements PhotoRepository {
  constructor(private readonly api: ApiClient) {}
  async listForChild(childId: ChildId): Promise<ReadonlyArray<Photo>> {
    const { photos } = await this.api.call<{ photos: Row[] }>('GET', `/children/${childId}/photos`)
    return photos.map((p) => ({
      id: asId<PhotoId>(p.id), takenAt: new Date(p.takenAt), by: asId<StaffId>('nursery'), caption: p.caption || undefined, children: [childId], kind: 'photo',
      url: this.api.base + p.fullUrl, thumbnailUrl: this.api.base + p.thumbUrl, tone: '#D9D4C7', // shown while the picture loads
    }))
  }
}
