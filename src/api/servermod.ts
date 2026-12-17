import type { PageParams, PageResult } from '@/types/api'
import { http } from '@/utils/request'

/** Steam 不可用时名称和图片可能为空。 */
export interface Mod {
  modID: string
  modName: string
  img: string
  url: string
  isAdded: boolean
  /** false 表示模组已删除或下架。 */
  isAvailable: boolean
}

export type ModSort = 'popular' | 'trend' | 'recent' | 'updated' | 'vote'

/** 省略 keyword 时按 sort 浏览，后续分页使用 nextCursor。 */
export interface SearchModParams {
  keyword?: string
  sort?: ModSort
  cursor?: string
  pageSize?: number
}

/** nextCursor 为空表示已到末页。 */
export interface ModSearchResult {
  list: Mod[]
  total: number
  nextCursor: string
}

export const searchMods = (serverID: number, gameCode: string, params: SearchModParams) =>
  http.get<ModSearchResult>(`/server/${serverID}/mods/${gameCode}/workshop`, params)

export const getServerMods = (serverID: number, gameCode: string, params: PageParams) =>
  http.get<PageResult<Mod>>(`/server/${serverID}/mods/${gameCode}`, params)

/** 仅登记模组 ID，启用状态由存档控制。 */
export const addMod = (serverID: number, gameCode: string, modID: string) =>
  http.post<Mod>(`/server/${serverID}/mods/${gameCode}`, { modID })

export const removeMod = (serverID: number, gameCode: string, modID: string) =>
  http.delete<void>(`/server/${serverID}/mods/${gameCode}/${modID}`)
