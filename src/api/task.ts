import type { PageParams, PageResult } from '@/types/api'
import { http } from '@/utils/request'

export type TaskStatus = 'pending' | 'running' | 'succeeded' | 'failed'

export type TaskStage = 'queued' | 'connecting' | 'uploading' | 'installing' | 'waiting_online' | 'executing'

export const TASK_TYPE_AGENT_INSTALL = 'agent_install'
export const TASK_TYPE_GAME_DEPLOY = 'game_deploy'
export const TASK_TYPE_GAME_UPDATE = 'game_update'
export const TASK_TYPE_DST_INIT = 'dst_init'
export const TASK_TYPE_DST_CREATE = 'dst_create'
export const TASK_TYPE_DST_UPDATE = 'dst_update'
export const TASK_TYPE_DST_START = 'dst_start'
export const TASK_TYPE_DST_STOP = 'dst_stop'
export const TASK_TYPE_DST_STATUS = 'dst_status'
export const TASK_TYPE_DST_DELETE = 'dst_delete'
export const TASK_TYPE_DST_WORLD = 'dst_world'

export const TASK_TYPE_MAP: Record<string, string> = {
  [TASK_TYPE_AGENT_INSTALL]: '安装或更新 Agent',
  [TASK_TYPE_GAME_DEPLOY]: '部署游戏',
  [TASK_TYPE_GAME_UPDATE]: '更新游戏',
  [TASK_TYPE_DST_INIT]: '初始化存档',
  [TASK_TYPE_DST_CREATE]: '创建存档',
  [TASK_TYPE_DST_UPDATE]: '更新存档配置',
  [TASK_TYPE_DST_START]: '启动存档',
  [TASK_TYPE_DST_STOP]: '停止存档',
  [TASK_TYPE_DST_STATUS]: '查询存档状态',
  [TASK_TYPE_DST_DELETE]: '删除存档',
  [TASK_TYPE_DST_WORLD]: '应用世界设置'
}

export type TaskResource = 'server' | 'dst'

export interface Task {
  id: number
  name: string
  type: string
  status: TaskStatus
  stage: TaskStage
  resourceType: TaskResource
  resourceID: number
  errorMessage: string
  startedAt: string | null
  finishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface TaskListItem extends Task {
  /** 资源删除后为空，历史任务和日志仍可查看。 */
  resourceName: string
}

export type TaskListParams = PageParams & {
  type?: string
  status?: TaskStatus
  resourceType?: TaskResource
  resourceID?: number
  createdFrom?: string
  createdBefore?: string
}

export const TASK_STATUS_MAP: Record<TaskStatus, { label: string; type: 'info' | 'primary' | 'success' | 'danger' }> = {
  pending: { label: '待执行', type: 'info' },
  running: { label: '执行中', type: 'primary' },
  succeeded: { label: '成功', type: 'success' },
  failed: { label: '失败', type: 'danger' }
}

export const TASK_STAGE_MAP: Record<TaskStage, string> = {
  queued: '排队中',
  connecting: '连接服务器',
  uploading: '上传文件',
  installing: '安装服务',
  waiting_online: '等待上线',
  executing: '执行中'
}

export interface TaskLog {
  id: number
  taskID: number
  content: string
  createdAt: string
}

export const isTaskActive = (task: Task) => task.status === 'pending' || task.status === 'running'

export const getTask = (id: number) => http.get<Task>(`/tasks/${id}`)

export const getTaskList = (params: TaskListParams) => http.get<PageResult<TaskListItem>>('/tasks', params)

export async function getActiveTasks() {
  const tasks: Task[] = []
  let beforeID = 0
  while (true) {
    const batch = await http.get<Task[]>('/tasks/active', { beforeID })
    tasks.push(...batch)
    if (batch.length < 100) return tasks
    beforeID = batch[batch.length - 1]!.id
  }
}

/** afterID 为上一批最后一条日志的 ID。 */
export const getTaskLogs = (id: number, afterID = 0) => http.get<TaskLog[]>(`/tasks/${id}/logs`, { afterID })
