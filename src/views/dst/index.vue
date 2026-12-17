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
      <el-button type="primary" :icon="Plus" @click="isCreateVisible = true">新建</el-button>
      <ServerSelect
        v-model="serverID"
        placeholder="全部服务器"
        clearable
        class="server-select"
        @change="handleFilter"
      />
    </template>

    <el-table-column prop="name" label="名称" min-width="140" />
    <el-table-column prop="serverName" label="所属服务器" min-width="140" />
    <el-table-column prop="slot" label="槽位" width="80" />
    <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip :formatter="dash" />
    <el-table-column prop="maxPlayers" label="最大人数" width="100" />
    <el-table-column label="模组" width="90">
      <template #default="{ row }: { row: DstListItem }">{{ row.mods.length }} 个</template>
    </el-table-column>
    <el-table-column prop="createdAt" label="创建时间" width="170" :formatter="dateTime" />
    <el-table-column label="状态" width="100" fixed="right">
      <template #default="{ row }: { row: DstListItem }">
        <el-tag v-if="activeTask(row.id)?.type === TASK_TYPE_DST_START" type="primary">启动中</el-tag>
        <el-tag v-else-if="activeTask(row.id)?.type === TASK_TYPE_DST_STOP" type="warning">停止中</el-tag>
        <el-tag v-else-if="activeTask(row.id)?.type === TASK_TYPE_DST_STATUS" type="primary">查询中</el-tag>
        <el-tag v-else-if="activeTask(row.id)?.type === TASK_TYPE_DST_DELETE" type="danger">删除中</el-tag>
        <el-tag v-else-if="row.status === DST_STATUS_RUNNING" type="success">运行中</el-tag>
        <el-tag v-else type="info">已停止</el-tag>
      </template>
    </el-table-column>
    <el-table-column label="操作" width="300" fixed="right">
      <template #default="{ row }: { row: DstListItem }">
        <el-button v-if="activeTask(row.id)" link type="primary" @click="handleShowLog(activeTask(row.id))">
          查看日志
        </el-button>
        <el-button
          v-else-if="row.status === DST_STATUS_RUNNING"
          link
          type="warning"
          :loading="pending.get(row.id) === 'control'"
          :disabled="pending.has(row.id)"
          @click="handleControl(row, stopDst)"
        >
          停止
        </el-button>
        <el-button
          v-else
          link
          type="success"
          :loading="pending.get(row.id) === 'control'"
          :disabled="pending.has(row.id)"
          @click="handleControl(row, startDst)"
          >启动</el-button
        >
        <el-button
          v-if="!activeTask(row.id)"
          link
          type="primary"
          :loading="pending.get(row.id) === 'status'"
          :disabled="pending.has(row.id)"
          @click="handleCheckStatus(row)"
          >状态</el-button
        >
        <el-button link type="primary" @click="router.push(`/dst/${row.id}`)">详情</el-button>
        <el-button link type="primary" :disabled="pending.has(row.id) || !!activeTask(row.id)" @click="handleEdit(row)"
          >编辑</el-button
        >
        <el-button
          v-if="!activeTask(row.id)"
          link
          type="danger"
          :loading="pending.get(row.id) === 'delete'"
          :disabled="pending.has(row.id)"
          @click="handleDelete(row)"
          >删除</el-button
        >
      </template>
    </el-table-column>
  </PageTable>

  <DstCreateDialog v-model="isCreateVisible" @success="load" />
  <DstFormDialog v-if="editing" v-model="isEditVisible" :dst="editing" @success="load" />
  <TaskLogDialog v-model="isLogVisible" :task="logTask" />
</template>

<script setup lang="ts">
import {
  checkDstStatus,
  deleteDst,
  DST_STATUS_RUNNING,
  getDstList,
  startDst,
  stopDst,
  type DstListItem
} from '@/api/dst'
import {
  isTaskActive,
  TASK_TYPE_DST_DELETE,
  TASK_TYPE_DST_START,
  TASK_TYPE_DST_STATUS,
  TASK_TYPE_DST_STOP,
  type Task
} from '@/api/task'
import PageTable from '@/components/PageTable.vue'
import { useSubmitting } from '@/composables/useSubmitting'
import TaskLogDialog from '@/components/TaskLogDialog.vue'
import { usePageList } from '@/composables/usePageList'
import { formatDateTime } from '@/utils/format'
import { Plus } from '@element-plus/icons-vue'
import { useTaskStore } from '@/stores/task'
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ServerSelect from './components/ServerSelect.vue'
import DstCreateDialog from './components/DstCreateDialog.vue'
import DstFormDialog from './components/DstFormDialog.vue'

const router = useRouter()
const { pending, submit } = useSubmitting()

const serverID = ref<number>()
const { list, total, isLoading, query, load } = usePageList((params) =>
  getDstList({ ...params, serverID: serverID.value })
)

const isCreateVisible = ref(false)
const isEditVisible = ref(false)
const editing = ref<DstListItem>()

function handleEdit(dst: DstListItem) {
  editing.value = dst
  isEditVisible.value = true
}

const taskStore = useTaskStore()
const isLogVisible = ref(false)
const logTask = ref<Task>()

const activeTask = (dstID: number) =>
  taskStore.tasks.find((t) => t.resourceType === 'dst' && t.resourceID === dstID && isTaskActive(t))

function handleShowLog(task?: Task) {
  logTask.value = task
  isLogVisible.value = true
}

function handleControl(row: DstListItem, action: (id: number) => Promise<Task>) {
  submit(row.id, 'control', async () => {
    handleShowLog(taskStore.upsert(await action(row.id)))
  })
}

function handleCheckStatus(row: DstListItem) {
  submit(row.id, 'status', async () => {
    taskStore.upsert(await checkDstStatus(row.id))
  })
}

// Agent 离线时仅删除平台记录，保留服务器文件。
function handleDelete(row: DstListItem) {
  submit(row.id, 'delete', async () => {
    const isOnline = row.isAgentOnline
    const tip = isOnline
      ? '将停止该存档并删除服务器上的存档文件（包括世界存档），删除后不可恢复。'
      : `Agent 当前离线，只能删除平台记录，服务器上的存档文件 Cluster_${row.slot} 需要登录服务器手动删除。`
    await ElMessageBox.confirm(`确定删除存档「${row.name}」吗？${tip}`, '删除确认', { type: 'warning' })
    const task = await deleteDst(row.id, !isOnline)
    if (task) {
      handleShowLog(taskStore.upsert(task))
      return
    }
    ElMessage.success('删除成功')
    await load()
  })
}

watch(
  () => taskStore.agentStatus,
  (status) => {
    if (!status) return
    for (const dst of list.value) {
      if (dst.serverID === status.serverID) dst.isAgentOnline = status.isOnline
    }
  }
)

const CONTROL_TYPES = [TASK_TYPE_DST_START, TASK_TYPE_DST_STOP, TASK_TYPE_DST_STATUS, TASK_TYPE_DST_DELETE]

watch(
  () => taskStore.latest,
  async (task) => {
    if (!task || !CONTROL_TYPES.includes(task.type) || isTaskActive(task)) return
    const row = list.value.find((d) => d.id === task.resourceID)
    if (!row) return
    if (task.status === 'failed') {
      ElMessage.error(`${task.name}失败：${task.errorMessage}`)
      return load()
    }
    await load()
    if (task.type !== TASK_TYPE_DST_STATUS) return ElMessage.success(`${task.name}成功`)
    const isRunning = list.value.find((d) => d.id === row.id)?.status === DST_STATUS_RUNNING
    ElMessage.info(`存档「${row.name}」${isRunning ? '运行中' : '已停止'}`)
  }
)

function handleFilter() {
  query.page = 1
  load()
}

const dash = (_row: unknown, _col: unknown, value: string) => value || '-'
const dateTime = (_row: unknown, _col: unknown, value: string) => formatDateTime(value)
</script>

<style scoped>
.server-select {
  width: 220px;
  margin-left: 12px;
}
</style>
