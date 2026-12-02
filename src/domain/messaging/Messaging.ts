import type { ChildId, MessageId, StaffId, ThreadId } from '../shared/Ids'

export type Recipient = { kind: 'roomLead'; staffId: StaffId; name: string } | { kind: 'office'; name: string }

export type Message = Readonly<{
  id: MessageId
  threadId: ThreadId
  at: Date
  from: 'guardian' | 'staff'
  authorName: string
  text: string
  readAt?: Date
}>

export type Thread = Readonly<{
  id: ThreadId
  childId: ChildId
  recipient: Recipient
  subject: string
  lastMessage: Message
  unread: number
  readOnly?: boolean // a notice from the nursery to every family: it can be read but not answered
}>

export interface MessageRepository {
  listThreads(childId: ChildId): Promise<ReadonlyArray<Thread>>
  messages(threadId: ThreadId): Promise<ReadonlyArray<Message>>
  send(threadId: ThreadId, text: string): Promise<Message>
  markRead(threadId: ThreadId): Promise<void>
  start(childId: ChildId, subject: string, text: string): Promise<ThreadId>
}
