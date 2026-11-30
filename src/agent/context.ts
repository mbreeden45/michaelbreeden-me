import { createContext, useContext } from 'react'
import type { Msg } from './constants'

export interface AgentState {
  messages: Msg[]
  loading: boolean
  error: string
  /** Whether the floating dock's conversation panel is expanded. */
  open: boolean
  setOpen: (open: boolean) => void
  ask: (text: string) => Promise<void>
  clear: () => void
}

export const AgentCtx = createContext<AgentState | null>(null)

export function useAgent(): AgentState {
  const v = useContext(AgentCtx)
  if (!v) throw new Error('useAgent must be used inside <AgentProvider>')
  return v
}
