<template>
  <PageTable
    v-model:page="query.page"
    v-model:page-size="query.pageSize"
    :data="list"
    :total="total"
    :is-loading="isLoading"
    @change="load"
  >
    <template #toolbar>
      <el-button type="primary" :icon="Plus" @click="handleOpenDialog()">新增</el-button>
    </template>

    <el-table-column prop="name" label="名称" min-width="140" />
    <el-table-column prop="ip" label="IP" min-width="140" />
    <el-table-column prop="port" label="SSH 端口" width="100" />
    <el-table-column prop="osName" label="系统" min-width="120" :formatter="dash" />
    <el-table-column prop="arch" label="架构" width="90" :formatter="dash" />
    <ServerUsageColumns />
    <el-table-column prop="createdAt" label="创建时间" width="170" :formatter="dateTime" />
    <el-table-column label="Agent 状态" width="100" fixed="right">
      <template #default="{ row }">
        <el-tag v-if="isInstalling(row.id)" type="primary">{{ row.isAgentOnline ? '更新中' : '连接中' }}</el-tag>
        <el-tag v-else-if="row.isAgentOnline" type="success">在线</el-tag>
        <el-tag v-else type="info">离线</el-tag>
      </template>
    </el-table-column>
    <el-table-column label="操作" width="240" fixed="right">
      <template #default="{ row }">
        <el-button v-if="!isInstalling(row.id)" link type="primary" @click="handleInstall(row)">
          {{ row.isAgentOnline ? '更新 Agent' : '重新连接' }}
        </el-button>
        <el-button link type="primary" @click="handleDetail(row)">详情</el-button>
        <el-button link type="primary" @click="handleOpenDialog(row)">编辑</el-button>
        <el-button link type="danger" :loading="pending.has(row.id)" @click="handleDelete(row)">删除</el-button>
      </template>
    </el-table-column>
  </PageTable>

  <ServerFormDialog v-model="isDialogVisible" :server="editing" @success="load" />
</template>

<script setup lang="ts">
import { deleteServer, getServerList, type Server } from '@/api/server'
import { isTaskActive, TASK_TYPE_AGENT_INSTALL } from '@/api/task'
import PageTable from '@/components/PageTable.vue'
import { useSubmitting } from '@/composables/useSubmitting'
import { useAgentInstall } from '@/composables/useAgentInstall'
import { usePageList } from '@/composables/usePageList'
import { useTaskStore } from '@/stores/task'
import { formatDateTime } from '@/utils/format'
import ServerUsageColumns from '@/components/ServerUsageColumns.vue'
import { useServerEvents } from '@/composables/useServerEvents'
import { Plus } from '@element-plus/icons-vue'
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ServerFormDialog from './components/ServerFormDialog.vue'

const router = useRouter()
const { pending, submit } = useSubmitting()
const { list, total, isLoading, query, load } = usePageList(getServerList)
const taskStore = useTaskStore()
const { isInstalling, install: handleInstall } = useAgentInstall()

watch(
  () => taskStore.latest,
  (task) => {
    if (task?.type === TASK_TYPE_AGENT_INSTALL && !isTaskActive(task)) load()
  }
)

useServerEvents((id) => list.value.find((s) => s.id === id))

const isDialogVisible = ref(false)
const editing = ref<Server>()

function handleDetail(row: Server) {
  router.push(`/server/${row.id}`)
}

function handleOpenDialog(server?: Server) {
  editing.value = server
  isDialogVisible.value = true
}

function handleDelete(row: Server) {
  submit(row.id, 'delete', async () => {
    const tip = row.isAgentOnline
      ? '删除后会自动卸载服务器上的 Agent，已部署的游戏不受影响。'
      : 'Agent 当前离线，无法自动卸载，删除后请登录服务器手动删除 /opt/dst-agent 和 dst-agent 服务。'
    await ElMessageBox.confirm(`确定删除服务器「${row.name}」吗？${tip}`, '删除确认', { type: 'warning' })
    await deleteServer(row.id)
    ElMessage.success('删除成功')
    await load()
  })
}

const dash = (_row: unknown, _col: unknown, value: string | number) => String(value || '-')
const dateTime = (_row: unknown, _col: unknown, value: string) => formatDateTime(value)
</script>
