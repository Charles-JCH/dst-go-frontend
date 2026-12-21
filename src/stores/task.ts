import { getWSTicket } from '@/api/auth'
import type { Server, ServerMetrics } from '@/api/server'
import { getActiveTasks, getTask, isTaskActive, type Task, type TaskLog } from '@/api/task'
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'

export interface AgentStatus {
  serverID: number
  isOnline: boolean
}

export type SysInfo = Pick<Server, 'cpu' | 'ram' | 'disk' | 'osName' | 'arch'> & { serverID: number }

export type ServerMetricsEvent = ServerMetrics & { serverID: number }

type RealtimeEvent =
  | { type: 'ready' }
  | { type: 'task'; data: Task }
  | { type: 'task_log'; data: TaskLog }
  | { type: 'agent_status'; data: AgentStatus }
  | { type: 'sysinfo'; data: SysInfo }
  | { type: 'metrics'; data: ServerMetricsEvent }

const RECONNECT_DELAY = 3000
/** 数量上限仅适用于已结束的任务。 */
const MAX_FINISHED_TASKS = 20

function wsURL() {
  const url = new URL(`${import.meta.env.VITE_API_BASE_URL}/ws`, location.href)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.toString()
}

export const useTaskStore = defineStore('task', () => {
  const tasks = ref<Task[]>([])
  const logTask = shallowRef<Task>()
  /** 每次订阅成功后通知日志窗口补查。 */
  const connectionVersion = ref(0)
  const latest = shallowRef<Task>()
  const latestLog = shallowRef<TaskLog>()
  const agentStatus = shallowRef<AgentStatus>()
  const sysInfo = shallowRef<SysInfo>()
  const metrics = shallowRef<ServerMetricsEvent>()
  const activeCount = computed(() => tasks.value.filter(isTaskActive).length)

  let socket: WebSocket | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let isStopped = true
  let session = 0

  // 合并 HTTP 响应和实时推送，防止旧状态覆盖新状态。
  function upsert(task: Task, replaceID?: number): Task {
    if (replaceID && replaceID !== task.id) tasks.value = tasks.value.filter((t) => t.id !== replaceID)
    const current = tasks.value.find((t) => t.id === task.id)
    if (current) {
      if (!isTaskActive(current) || (current.status === 'running' && task.status === 'pending')) return current
      if (
        current.status === task.status &&
        (current.stage === task.stage || Date.parse(task.updatedAt) < Date.parse(current.updatedAt))
      ) {
        return current
      }
    }
    let finished = isTaskActive(task) ? 0 : 1
    const rest = tasks.value.filter((t) => {
      if (t.id === task.id) return false
      if (isTaskActive(t)) return true
      return ++finished <= MAX_FINISHED_TASKS
    })
    tasks.value = [task, ...rest]
    latest.value = task
    return task
  }

  // 订阅后再读快照，单独补查断线期间结束的任务。
  async function refresh(ws: WebSocket) {
    const previous = tasks.value.filter(isTaskActive)
    const active = await getActiveTasks().catch(() => null)
    if (!active || socket !== ws) return
    for (const task of active.reverse()) upsert(task)
    const ids = new Set(active.map((t) => t.id))
    for (const task of previous) {
      if (socket !== ws) return
      if (ids.has(task.id)) continue
      const updated = await getTask(task.id).catch(() => null)
      if (updated && socket === ws) upsert(updated)
    }
  }

  async function open() {
    const current = session
    const res = await getWSTicket().catch(() => null)
    if (isStopped || current !== session) return
    if (!res) return scheduleReconnect()

    const ws = new WebSocket(wsURL())
    socket = ws
    // 通过首帧发送 ticket，避免写入 URL 日志。
    ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', ticket: res.ticket }))
    ws.onmessage = (e: MessageEvent<string>) => {
      if (socket !== ws) return
      const event = JSON.parse(e.data) as RealtimeEvent
      if (event.type === 'ready') {
        connectionVersion.value++
        refresh(ws)
      } else if (event.type === 'task') upsert(event.data)
      else if (event.type === 'task_log') latestLog.value = event.data
      else if (event.type === 'agent_status') agentStatus.value = event.data
      else if (event.type === 'sysinfo') sysInfo.value = event.data
      else if (event.type === 'metrics') metrics.value = event.data
    }
    ws.onclose = () => {
      if (socket !== ws) return
      socket = undefined
      scheduleReconnect()
    }
  }

  function scheduleReconnect() {
    if (isStopped) return
    clearTimeout(timer)
    timer = setTimeout(open, RECONNECT_DELAY)
  }

  function connect() {
    if (!isStopped) return
    isStopped = false
    open()
  }

  function disconnect() {
    isStopped = true
    session++
    clearTimeout(timer)
    socket?.close()
    socket = undefined
    tasks.value = []
    logTask.value = undefined
    latest.value = undefined
    latestLog.value = undefined
    agentStatus.value = undefined
    sysInfo.value = undefined
    metrics.value = undefined
  }

  return {
    tasks,
    logTask,
    connectionVersion,
    latest,
    latestLog,
    agentStatus,
    sysInfo,
    metrics,
    activeCount,
    upsert,
    connect,
    disconnect
  }
})
