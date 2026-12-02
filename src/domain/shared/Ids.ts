// Branded ids: a ChildId can never be passed where a ThreadId is expected.
declare const brand: unique symbol
export type Brand<T, B extends string> = T & { readonly [brand]: B }

export type ChildId = Brand<string, 'ChildId'>
export type GuardianId = Brand<string, 'GuardianId'>
export type RoomId = Brand<string, 'RoomId'>
export type StaffId = Brand<string, 'StaffId'>
export type PhotoId = Brand<string, 'PhotoId'>
export type ThreadId = Brand<string, 'ThreadId'>
export type MessageId = Brand<string, 'MessageId'>
export type InvoiceId = Brand<string, 'InvoiceId'>
export type ReceiptId = Brand<string, 'ReceiptId'>

export const asId = <T extends Brand<string, string>>(v: string) => v as T
