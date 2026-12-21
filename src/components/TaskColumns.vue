<template>
  <el-table-column prop="name" label="任务" min-width="180" show-overflow-tooltip />
  <el-table-column v-if="!isResourceHidden" label="关联资源" min-width="170" show-overflow-tooltip>
    <template #default="{ row }: { row: TaskListItem }">
      <el-button
        v-if="row.resourceName"
        type="primary"
        link
        @click="
          router.push({
            name: row.resourceType === 'server' ? 'ServerDetail' : 'DstDetail',
            params: { id: row.resourceID }
          })
        "
      >
        {{ row.resourceType === 'server' ? '服务器' : '存档' }} · {{ row.resourceName }}
      </el-button>
      <el-text v-else type="info"
        >{{ row.resourceType === 'server' ? '服务器' : '存档' }} #{{ row.resourceID }} 已删除</el-text
      >
    </template>
  </el-table-column>
  <el-table-column label="状态" width="94">
    <template #default="{ row }: { row: TaskListItem }">
      <el-tag :type="TASK_STATUS_MAP[row.status].type">{{ TASK_STATUS_MAP[row.status].label }}</el-tag>
    </template>
  </el-table-column>
  <el-table-column label="进度 / 失败原因" min-width="154" show-overflow-tooltip>
    <template #default="{ row }: { row: TaskListItem }">
      <el-text v-if="row.status === 'failed'" type="danger">{{ row.errorMessage || '执行失败' }}</el-text>
      <span v-else>{{ isTaskActive(row) ? TASK_STAGE_MAP[row.stage] || '—' : '已完成' }}</span>
    </template>
  </el-table-column>
  <el-table-column label="执行耗时" width="126">
    <template #default="{ row }: { row: TaskListItem }">
      {{ duration(row) }}
    </template>
  </el-table-column>
  <el-table-column label="创建时间" width="174">
    <template #default="{ row }: { row: TaskListItem }">{{ formatDateTime(row.createdAt) }}</template>
  </el-table-column>
  <el-table-column label="操作" fixed="right" width="106">
    <template #default="{ row }: { row: TaskListItem }">
      <TaskActions :key="row.id" :task="row" />
    </template>
  </el-table-column>
</template>

<script setup lang="ts">
import { isTaskActive, TASK_STAGE_MAP, TASK_STATUS_MAP, type TaskListItem } from '@/api/task'
import TaskActions from '@/components/TaskActions.vue'
import { formatDateTime, formatDuration } from '@/utils/format'
import { useTimestamp } from '@vueuse/core'
import { onActivated, onDeactivated } from 'vue'
import { useRouter } from 'vue-router'

defineProps<{ isResourceHidden?: boolean }>()
const router = useRouter()
const { timestamp: now, pause, resume } = useTimestamp({ interval: 1000, controls: true })
onActivated(resume)
onDeactivated(pause)

function duration(task: TaskListItem) {
  if (!task.startedAt) return '—'
  const end = task.finishedAt ? Date.parse(task.finishedAt) : now.value
  return formatDuration(end - Date.parse(task.startedAt))
}
</script>
