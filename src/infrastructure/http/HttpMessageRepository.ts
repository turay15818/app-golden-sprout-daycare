import type { Message, MessageRepository, Thread } from '../../domain/messaging/Messaging'
import { asId, type ChildId, type MessageId, type ThreadId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'

type ThreadRow = { id: string; kind: 'conversation' | 'notice'; subject: string; lastAt: string; lastText: string | null; lastFrom: 'guardian' | 'staff' | null; lastBy: string | null; unread: number }
type MessageRow = { id: string; at: string; from: 'guardian' | 'staff'; authorName: string; text: string; readAt: string | null }

const message = (threadId: ThreadId, m: MessageRow): Message => ({
  id: asId<MessageId>(m.id), threadId, at: new Date(m.at), from: m.from, authorName: m.from === 'guardian' ? 'You' : m.authorName, text: m.text, readAt: m.readAt ? new Date(m.readAt) : undefined,
})

/** A parent's conversations with the nursery for one child. Notices the nursery sends to families show in the same list, read only. */
export class HttpMessageRepository implements MessageRepository {
  constructor(private readonly api: ApiClient) {}

  async listThreads(childId: ChildId): Promise<ReadonlyArray<Thread>> {
    const { threads } = await this.api.call<{ threads: ThreadRow[] }>('GET', `/children/${childId}/threads`)
    return threads.map((t): Thread => {
      const id = asId<ThreadId>(t.id)
      return {
        id, childId, recipient: { kind: 'office', name: 'The nursery' }, subject: t.subject, unread: t.unread, readOnly: t.kind === 'notice' || undefined,
        lastMessage: { id: asId<MessageId>(`last-${t.id}`), threadId: id, at: new Date(t.lastAt), from: t.lastFrom ?? 'staff', authorName: t.lastFrom === 'guardian' ? 'You' : t.lastBy ?? 'The nursery', text: t.lastText ?? '' },
      }
    })
  }

  async messages(threadId: ThreadId): Promise<ReadonlyArray<Message>> {
    const { messages } = await this.api.call<{ messages: MessageRow[] }>('GET', `/threads/${encodeURIComponent(threadId)}/messages`)
    return messages.map((m) => message(threadId, m))
  }

  async send(threadId: ThreadId, text: string): Promise<Message> {
    return message(threadId, await this.api.call<MessageRow>('POST', `/threads/${encodeURIComponent(threadId)}/messages`, { text }))
  }

  async markRead(threadId: ThreadId): Promise<void> {
    await this.api.call('POST', `/threads/${encodeURIComponent(threadId)}/read`).catch(() => undefined) // opening a thread must never fail because marking it read did
  }

  async start(childId: ChildId, subject: string, text: string): Promise<ThreadId> {
    const r = await this.api.call<{ id: string }>('POST', `/children/${childId}/threads`, { subject, text })
    return asId<ThreadId>(r.id)
  }
}
