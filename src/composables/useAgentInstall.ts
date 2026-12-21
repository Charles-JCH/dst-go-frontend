import { installAgent, type Server } from '@/api/server'
import { isTaskActive, TASK_TYPE_AGENT_INSTALL } from '@/api/task'
import { useTaskStore } from '@/stores/task'
import { useSubmitting } from '@/composables/useSubmitting'

/** 重连和升级共用安装流程，均会轮换令牌并重启 Agent。 */
export function useAgentInstall() {
  const taskStore = useTaskStore()
  const { pending, submit } = useSubmitting()

  function isInstalling(serverID: number) {
    return (
      pending.has(serverID) ||
      taskStore.tasks.some((t) => t.type === TASK_TYPE_AGENT_INSTALL && t.resourceID === serverID && isTaskActive(t))
    )
  }

  async function install(server: Pick<Server, 'id' | 'name' | 'isAgentOnline'>, replaceID?: number) {
    if (isInstalling(server.id)) return
    await submit(server.id, 'install', async () => {
      if (server.isAgentOnline) {
        await ElMessageBox.confirm(
          `确定更新服务器「${server.name}」的 Agent 吗？更新期间 Agent 会短暂离线，已运行的游戏不受影响。`,
          '更新确认',
          { type: 'warning' }
        )
      }
      taskStore.upsert(await installAgent(server.id), replaceID)
      ElMessage.success(`已开始${server.isAgentOnline ? '更新' : '重新连接'}，可在后台任务中查看进度`)
    })
  }

  return { isInstalling, install }
}
