import type { Card, PipelineData } from './types'

export const MSG = {
  THREAD_ACTIVATED: 'THREAD_ACTIVATED',
  CARD_MOVE: 'CARD_MOVE',
  CARD_MOVE_ACK: 'CARD_MOVE_ACK',
  CARD_MOVE_NACK: 'CARD_MOVE_NACK',
  PIPELINE_DATA: 'PIPELINE_DATA',
  SYNC_ERROR: 'SYNC_ERROR',
  ONLINE_STATUS: 'ONLINE_STATUS',
} as const

export type MsgType = typeof MSG[keyof typeof MSG]

export interface ThreadActivatedPayload {
  threadId: string
  subject: string
  snippet: string
  from: string
}

export interface CardMovePayload {
  cardId: string
  fromStageId: string
  toStageId: string
  newPosition: string
}

export interface CardMoveAckPayload {
  cardId: string
}

export interface CardMoveNackPayload {
  cardId: string
  serverState: Card | null   // null if card was not found in snapshot (should not happen in practice)
}

export interface SyncErrorPayload {
  message: string
}

export interface OnlineStatusPayload {
  online: boolean
}

export type MessagePayload =
  | { type: typeof MSG.THREAD_ACTIVATED; payload: ThreadActivatedPayload }
  | { type: typeof MSG.CARD_MOVE; payload: CardMovePayload }
  | { type: typeof MSG.CARD_MOVE_ACK; payload: CardMoveAckPayload }
  | { type: typeof MSG.CARD_MOVE_NACK; payload: CardMoveNackPayload }
  | { type: typeof MSG.PIPELINE_DATA; payload: PipelineData }
  | { type: typeof MSG.SYNC_ERROR; payload: SyncErrorPayload }
  | { type: typeof MSG.ONLINE_STATUS; payload: OnlineStatusPayload }
