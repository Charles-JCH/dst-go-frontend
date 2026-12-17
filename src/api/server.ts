import type { Task } from '@/api/task'
import type { PageParams, PageResult } from '@/types/api'
import { http } from '@/utils/request'

export interface GameEnv {
  code: string
  name: string
}

/** ram 和 disk 单位为字节。 */
export interface Server {
  id: number
  name: string
  ip: string
  port: number
  username: string
  cpu: number
  ram: number
  disk: number
  osName: string
  arch: string
  gameEnv: GameEnv[]
  isAgentOnline: boolean
  /** 离线或暂无采样时为 null。 */
  metrics: ServerMetrics | null
  createdAt: string
  updatedAt: string
}

/** 内存和磁盘单位为字节，网络速率单位为字节/秒。 */
export interface ServerMetrics {
  time: string
  cpuPercent: number
  ramUsed: number
  diskUsed: number
  load1: number
  netRx: number
  netTx: number
}

export interface CreateServerParams {
  name: string
  ip: string
  port: number
  username: string
  password: string
}

export type UpdateServerParams = Pick<CreateServerParams, 'name'> & { password?: string }

export const getServerList = (params: PageParams) => http.get<PageResult<Server>>('/server', params)

export const getServer = (id: number) => http.get<Server>(`/server/${id}`)

/** 创建服务器时自动安排 Agent 安装。 */
export const createServer = (data: CreateServerParams) => http.post<Server>('/server', data)

export const updateServer = (id: number, data: UpdateServerParams) => http.put<void>(`/server/${id}`, data)

export const deleteServer = (id: number) => http.delete<void>(`/server/${id}`)

export const installAgent = (id: number) => http.post<Task>(`/server/${id}/agent/install`)

/** 按时间升序返回 Agent 心跳采样。 */
export const getServerMetrics = (id: number) => http.get<{ list: ServerMetrics[] }>(`/server/${id}/metrics`)

export const deployGame = (id: number, gameCode: string) => http.post<Task>(`/server/${id}/deploy`, { gameCode })

/** 版本一致时无需停服。 */
export const updateGame = (id: number, gameCode: string) => http.post<Task>(`/server/${id}/game/update`, { gameCode })
