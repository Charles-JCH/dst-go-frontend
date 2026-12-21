import type { Server } from '@/api/server'
import { useTaskStore } from '@/stores/task'
import { watch } from 'vue'

/** 只更新当前视图里的服务器，离线时清理过期采样。 */
export function useServerEvents(find: (id: number) => Server | undefined) {
  const store = useTaskStore()
  watch(
    () => store.agentStatus,
    (event) => {
      if (!event) return
      const server = find(event.serverID)
      if (!server) return
      server.isAgentOnline = event.isOnline
      if (!event.isOnline) server.metrics = null
    }
  )
  watch(
    () => store.metrics,
    (event) => {
      if (!event) return
      const { serverID, ...metrics } = event
      const server = find(serverID)
      if (server?.isAgentOnline) server.metrics = metrics
    }
  )
  watch(
    () => store.sysInfo,
    (event) => {
      if (!event) return
      const { serverID, ...fields } = event
      const server = find(serverID)
      if (server) Object.assign(server, fields)
    }
  )
}
