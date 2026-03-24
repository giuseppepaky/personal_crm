import { useEffect, useRef, useState, useCallback } from 'react'
import { MSG } from '../../shared/messages'
import type { PipelineData, Card } from '../../shared/types'
import type { CardMovePayload, MessagePayload } from '../../shared/messages'
import { between, needsRebalance, rebalance } from '../../shared/lexorank'

export function usePipeline() {
  const [pipelineData, setPipelineData] = useState<PipelineData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [online, setOnline] = useState(true)

  const lastSeq = useRef(0)
  const pendingMoves = useRef<Set<string>>(new Set())

  useEffect(() => {
    // Request initial pipeline data from background
    chrome.runtime.sendMessage({ type: 'GET_PIPELINE_DATA' }).catch(() => setLoading(false))

    const listener = (message: MessagePayload) => {
      switch (message.type) {
        case MSG.PIPELINE_DATA: {
          if (message.payload.seq <= lastSeq.current) break // stale
          lastSeq.current = message.payload.seq
          setPipelineData(prev => {
            if (!prev) return message.payload
            // Merge: skip cards in pendingMoves
            const mergedCards = message.payload.cards.map(serverCard => {
              if (pendingMoves.current.has(serverCard.id)) {
                return prev.cards.find(c => c.id === serverCard.id) ?? serverCard
              }
              return serverCard
            })
            return { ...message.payload, cards: mergedCards }
          })
          setLoading(false)
          break
        }
        case MSG.CARD_MOVE_ACK:
          pendingMoves.current.delete(message.payload.cardId)
          break
        case MSG.CARD_MOVE_NACK:
          pendingMoves.current.delete(message.payload.cardId)
          if (message.payload.serverState) {
            setPipelineData(prev => {
              if (!prev) return prev
              return {
                ...prev,
                cards: prev.cards.map(c =>
                  c.id === message.payload.cardId ? message.payload.serverState! : c
                ),
              }
            })
          }
          break
        case MSG.SYNC_ERROR:
          setError(message.payload.message)
          break
        case MSG.ONLINE_STATUS:
          setOnline(message.payload.online)
          break
      }
    }

    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [])

  const moveCard = useCallback((payload: CardMovePayload) => {
    pendingMoves.current.add(payload.cardId)

    // Optimistic update
    setPipelineData(prev => {
      if (!prev) return prev
      return {
        ...prev,
        cards: prev.cards.map(c =>
          c.id === payload.cardId
            ? { ...c, stage_id: payload.toStageId, position: payload.newPosition }
            : c
        ),
      }
    })

    chrome.runtime.sendMessage({ type: MSG.CARD_MOVE, payload }).catch(() => {
      pendingMoves.current.delete(payload.cardId)
      setError('Failed to move card')
    })

    // Check if rebalance needed after move
    if (needsRebalance(payload.newPosition)) {
      triggerRebalance(payload.toStageId)
    }
  }, [])

  function triggerRebalance(stageId: string) {
    setPipelineData(prev => {
      if (!prev) return prev
      const stageCards = prev.cards
        .filter(c => c.stage_id === stageId)
        .sort((a, b) => a.position.localeCompare(b.position))
      const newPositions = rebalance(stageCards.length)
      const rebalanced = stageCards.map((c, i) => ({ ...c, position: newPositions[i] }))
      const updatedCards = prev.cards.map(c => rebalanced.find(r => r.id === c.id) ?? c)

      // Batch write to Supabase
      chrome.runtime.sendMessage({
        type: 'REBALANCE_CARDS',
        payload: rebalanced.map(c => ({ id: c.id, position: c.position, stage_id: c.stage_id })),
      }).catch(console.error)

      return { ...prev, cards: updatedCards }
    })
  }

  function getPositionBetween(
    cards: Card[],
    stageId: string,
    afterIndex: number | null
  ): string {
    const stageCards = cards
      .filter(c => c.stage_id === stageId)
      .sort((a, b) => a.position.localeCompare(b.position))

    if (afterIndex === null) return between(null, stageCards[0]?.position ?? null)
    const before = stageCards[afterIndex]?.position ?? null
    const after = stageCards[afterIndex + 1]?.position ?? null
    return between(before, after)
  }

  return { pipelineData, loading, error, online, moveCard, getPositionBetween }
}
