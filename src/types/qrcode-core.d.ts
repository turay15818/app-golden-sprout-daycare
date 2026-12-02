declare module 'qrcode/lib/core/qrcode' {
  type Modules = { size: number; get(row: number, col: number): number }
  export function create(text: string, options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' }): { modules: Modules }
}
