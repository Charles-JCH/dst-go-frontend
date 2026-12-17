import type { Task } from '@/api/task'
import type { PageParams, PageResult } from '@/types/api'
import { http } from '@/utils/request'

export const DST_STATUS_STOPPED = 0
export const DST_STATUS_RUNNING = 1

export interface Dst {
  id: number
  serverID: number
  slot: number
  name: string
  description: string
  maxPlayers: number
  hasPassword: boolean
  status: number
  mods: string[]
  /** 两个分片仅返回非默认项，缺省值取 WorldOption.default。 */
  masterOverrides: Record<string, string>
  cavesOverrides: Record<string, string>
  isWorldPending: boolean
  createdAt: string
  updatedAt: string
}

export interface DstListItem extends Dst {
  serverName: string
  isAgentOnline: boolean
}

/** 省略 serverID 时查询所有服务器。 */
export interface ListDstParams extends PageParams {
  serverID?: number
}

export const getDstList = (params: ListDstParams) => http.get<PageResult<DstListItem>>('/dst', params)

export const getDst = (id: number) => http.get<Dst>(`/dst/${id}`)

/** worldgen 仅在创建世界时生效，settings 在重启后生效。 */
export interface WorldOption {
  name: string
  label: string
  category: 'worldgen' | 'settings'
  group: string
  groupLabel: string
  default: string
  options: { value: string; label: string }[]
}

export interface WorldOptions {
  master: WorldOption[]
  caves: WorldOption[]
}

export const getWorldOptions = () => http.get<WorldOptions>('/dst/world-options')

export type WorldShard = 'master' | 'caves'

/** 只提交与默认值不同的设置。 */
export interface SaveDstWorldParams {
  shard: WorldShard
  overrides: Record<string, string>
}

/** 仅保存到平台，待手动应用。 */
export const saveDstWorld = (id: number, data: SaveDstWorldParams) => http.put<Dst>(`/dst/${id}/world`, data)

/** 将已保存的两个分片配置写入服务器。 */
export const applyDstWorld = (id: number) => http.post<Task>(`/dst/${id}/world/apply`)

/** 初始化会清空所选槽位的目录。 */
export interface InitDstParams {
  serverID: number
  slot: number
  clusterToken: string
}

export interface DstInfo {
  name: string
  description: string
  maxPlayers: number
  /** 创意工坊模组 ID */
  mods: string[]
}

/** 服务器、槽位和令牌取自初始化任务。 */
export type CreateDstParams = DstInfo & { initTaskID: number; password: string }

/** 省略密码或令牌时保留原值，密码传空串表示取消。 */
export type UpdateDstParams = Pick<DstInfo, 'name' | 'maxPlayers'> & {
  description?: string
  mods?: string[]
  password?: string
  clusterToken?: string
}

export const initDst = (data: InitDstParams) => http.post<Task>('/dst/init', data)

export const createDst = (data: CreateDstParams) => http.post<Task>('/dst', data)

export const updateDst = (id: number, data: UpdateDstParams) => http.put<Task>(`/dst/${id}`, data)

export const startDst = (id: number) => http.post<Task>(`/dst/${id}/start`)

export const stopDst = (id: number) => http.post<Task>(`/dst/${id}/stop`)

export const checkDstStatus = (id: number) => http.post<Task>(`/dst/${id}/status`)

/** 仅删除平台记录时返回 null，清理远程文件时返回任务。 */
export const deleteDst = (id: number, isRecordOnly = false) =>
  http.delete<Task | null>(`/dst/${id}`, { recordOnly: isRecordOnly })
