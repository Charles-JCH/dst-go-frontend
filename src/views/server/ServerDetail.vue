<template>
  <div v-loading="isLoading" class="detail">
    <template v-if="server">
      <el-card>
        <template #header>基本信息</template>
        <el-descriptions :column="3" border>
          <el-descriptions-item label="名称">{{ server.name }}</el-descriptions-item>
          <el-descriptions-item label="IP">{{ server.ip }}</el-descriptions-item>
          <el-descriptions-item label="SSH 端口">{{ server.port }}</el-descriptions-item>
          <el-descriptions-item label="SSH 用户名">{{ server.username }}</el-descriptions-item>
          <el-descriptions-item label="Agent">
            <el-tag v-if="isInstalling(serverID)" type="primary">{{
              server.isAgentOnline ? '更新中' : '连接中'
            }}</el-tag>
            <template v-else>
              <el-tag :type="server.isAgentOnline ? 'success' : 'info'">{{
                server.isAgentOnline ? '在线' : '离线'
              }}</el-tag>
              <el-button link type="primary" class="install" @click="handleInstall(server)">
                {{ server.isAgentOnline ? '更新 Agent' : '重新连接' }}
              </el-button>
            </template>
          </el-descriptions-item>
          <el-descriptions-item label="系统">{{ server.osName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="架构">{{ server.arch || '-' }}</el-descriptions-item>
          <el-descriptions-item label="CPU 核数">{{ server.cpu || '-' }}</el-descriptions-item>
          <el-descriptions-item label="内存">{{ formatBytes(server.ram) }}</el-descriptions-item>
          <el-descriptions-item label="磁盘（游戏分区）">{{ formatBytes(server.disk) }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDateTime(server.createdAt) }}</el-descriptions-item>
        </el-descriptions>
      </el-card>

      <ServerMetricsCard :server="server" />

      <el-card>
        <template #header>
          <div class="card-header">
            <span>游戏环境</span>
            <el-tooltip :disabled="server.isAgentOnline" content="Agent 离线，请先重新连接">
              <el-button type="primary" :icon="Plus" :disabled="!server.isAgentOnline" @click="isDeployVisible = true">
                部署游戏
              </el-button>
            </el-tooltip>
          </div>
        </template>
        <el-table v-if="server.gameEnv.length" :data="server.gameEnv">
          <el-table-column prop="name" label="游戏" min-width="160" />
          <el-table-column label="状态" width="120">
            <template #default>
              <el-tag v-if="activeUpdateTask" type="primary">更新中</el-tag>
              <el-tag v-else type="success">已部署</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120">
            <template #default="{ row }: { row: GameEnv }">
              <el-button v-if="activeUpdateTask" link type="primary" @click="taskStore.logTask = activeUpdateTask">
                查看日志
              </el-button>
              <el-tooltip v-else :disabled="server.isAgentOnline" content="Agent 离线，请先重新连接">
                <el-button
                  link
                  type="primary"
                  :disabled="!server.isAgentOnline"
                  :loading="pending.has(serverID)"
                  @click="handleUpdateGame(row)"
                >
                  检查更新
                </el-button>
              </el-tooltip>
            </template>
          </el-table-column>
        </el-table>
        <el-empty v-else description="尚未部署游戏环境" :image-size="80" />
      </el-card>

      <RecentTasks :serverID="serverID" />
    </template>
  </div>

  <DeployDialog v-if="server" v-model="isDeployVisible" :server="server" />
</template>

<script setup lang="ts">
import { getServer, updateGame, type GameEnv, type Server } from '@/api/server'
import { isTaskActive, TASK_TYPE_GAME_UPDATE } from '@/api/task'
import RecentTasks from '@/components/RecentTasks.vue'
import { useServerEvents } from '@/composables/useServerEvents'
import { useSubmitting } from '@/composables/useSubmitting'
import { useAgentInstall } from '@/composables/useAgentInstall'
import { useTaskStore } from '@/stores/task'
import { formatBytes, formatDateTime } from '@/utils/format'
import { Plus } from '@element-plus/icons-vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DeployDialog from './components/DeployDialog.vue'
import ServerMetricsCard from './components/ServerMetricsCard.vue'

const route = useRoute()
const router = useRouter()
const { pending, submit } = useSubmitting()
const serverID = Number(route.params.id)

const server = ref<Server>()
const isLoading = ref(true)
const taskStore = useTaskStore()
const { isInstalling, install: handleInstall } = useAgentInstall()
const isDeployVisible = ref(false)

/** 同一服务器的命令互斥，按类型即可定位当前更新任务。 */
const activeUpdateTask = computed(() =>
  taskStore.tasks.find((t) => t.type === TASK_TYPE_GAME_UPDATE && t.resourceID === serverID && isTaskActive(t))
)

function handleUpdateGame(env: GameEnv) {
  submit(serverID, 'update', async () => {
    await ElMessageBox.confirm(
      `将检查${env.name}是否有新版本，有新版本时自动下载更新。更新前需要先停止该服务器上所有运行中的存档，已是最新版本时不受影响。`,
      '检查更新',
      { type: 'info' }
    )
    taskStore.logTask = taskStore.upsert(await updateGame(serverID, env.code))
  })
}

onMounted(async () => {
  try {
    server.value = await getServer(serverID)
  } catch {
    router.replace('/server')
  } finally {
    isLoading.value = false
  }
})

watch(
  () => taskStore.latest,
  async (task) => {
    if (task?.resourceType !== 'server' || task.resourceID !== serverID) return
    if (!isTaskActive(task)) server.value = await getServer(serverID).catch(() => server.value)
  }
)

useServerEvents((id) => (id === serverID ? server.value : undefined))
</script>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
}

.install {
  margin-left: 8px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
