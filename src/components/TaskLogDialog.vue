<template>
  <el-dialog
    :model-value="!!task"
    :title="`${task?.name ?? ''} - 执行日志`"
    width="min(760px, 92vw)"
    append-to-body
    @update:model-value="task = undefined"
  >
    <TaskTerminal v-if="task" :taskID="task.id" />
  </el-dialog>
</template>

<script setup lang="ts">
import type { Task } from '@/api/task'
import TaskTerminal from '@/components/TaskTerminal.vue'

const task = defineModel<Task>()
</script>
