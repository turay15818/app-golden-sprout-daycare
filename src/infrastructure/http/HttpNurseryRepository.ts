import type { Nursery, NurseryRepository } from '../../domain/nursery/Nursery'
import { ApiClient } from './ApiClient'

type Row = { name: string; tagline: string; address: string; phone: string; email: string }

/** The nursery's own name and contact details, from the same settings the website uses. Cached for the life of the app. */
export class HttpNurseryRepository implements NurseryRepository {
  private cached: Promise<Nursery> | null = null
  constructor(private readonly api: ApiClient) {}
  profile(): Promise<Nursery> {
    this.cached ??= this.api.call<Row>('GET', '/nursery').then((n) => ({ name: n.name, tagline: n.tagline, address: n.address, phone: n.phone || undefined, email: n.email || undefined }))
    this.cached.catch(() => { this.cached = null }) // a failed load is retried next time, not remembered
    return this.cached
  }
}
