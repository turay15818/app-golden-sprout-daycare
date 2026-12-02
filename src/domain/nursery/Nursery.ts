export type Nursery = Readonly<{ name: string; tagline: string; address: string; phone?: string; email?: string }>

export interface NurseryRepository {
  profile(): Promise<Nursery>
}
