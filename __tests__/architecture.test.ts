import fs from 'fs'
import path from 'path'

// Dependency rule for DDD: inner layers never import outer ones, and the domain has no framework imports.
const SRC = path.join(__dirname, '..', 'src')
const files = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []))
const imports = (file: string) => [...fs.readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1])
const layerOf = (file: string) => path.relative(SRC, file).split(path.sep)[0]
const resolveLayer = (file: string, spec: string) => (spec.startsWith('.') ? layerOf(path.resolve(path.dirname(file), spec)) : null)

const allowed: Record<string, string[]> = {
  domain: ['domain'],
  application: ['domain', 'application'],
  infrastructure: ['domain', 'infrastructure'],
}

describe('layer boundaries', () => {
  for (const [layer, may] of Object.entries(allowed)) {
    it(`${layer} only depends on ${may.join(' + ')}`, () => {
      const bad: string[] = []
      for (const f of files(path.join(SRC, layer))) {
        for (const spec of imports(f)) {
          const target = resolveLayer(f, spec)
          if (target && !may.includes(target)) bad.push(`${path.relative(SRC, f)} -> ${spec}`)
        }
      }
      expect(bad).toEqual([])
    })
  }

  it('domain and application never import React or React Native', () => {
    const bad: string[] = []
    for (const layer of ['domain', 'application']) {
      for (const f of files(path.join(SRC, layer))) {
        for (const spec of imports(f)) if (/^react(-native)?($|\/)/.test(spec)) bad.push(`${path.relative(SRC, f)} -> ${spec}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('the app is TypeScript only', () => {
    const js = fs.readdirSync(SRC, { recursive: true }).filter((n) => /\.jsx?$/.test(String(n)))
    expect(js).toEqual([])
  })
})
