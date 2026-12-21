<template>
  <el-button link type="primary" @click="taskStore.logTask = task">日志</el-button>
  <el-button
    v-if="canRetry"
    link
    type="primary"
    :loading="isRetrying"
    :disabled="isInstalling(task.resourceID)"
    @click="handleRetry"
  >
    重试
  </el-button>
</template>

<script setup lang="ts">
import { getServer } from '@/api/server'
import { TASK_TYPE_AGENT_INSTALL, type Task } from '@/api/task'
import { useAgentInstall } from '@/composables/useAgentInstall'
import { useTaskStore } from '@/stores/task'
import { computed, ref } from 'vue'

const props = defineProps<{ task: Task & { resourceName?: string } }>()
const taskStore = useTaskStore()
const { install, isInstalling } = useAgentInstall()
const isRetrying = ref(false)
const canRetry = computed(() => {
  const { status, type, resourceName } = props.task
  return status === 'failed' && type === TASK_TYPE_AGENT_INSTALL && resourceName !== ''
})

async function handleRetry() {
  if (isRetrying.value) return
  const { id, resourceID } = props.task
  isRetrying.value = true
  try {
    // 历史任务失败后 Agent 可能已上线，按当前状态确认是否更新。
    await install(await getServer(resourceID), id)
  } catch {
    // 查询失败保留原任务。
  } finally {
    isRetrying.value = false
  }
}
</script>
