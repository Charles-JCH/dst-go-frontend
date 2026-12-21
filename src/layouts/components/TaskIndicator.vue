<template>
  <el-popover ref="popover" placement="bottom-end" :width="360" trigger="click">
    <template #reference>
      <el-badge :value="taskStore.activeCount" :hidden="!taskStore.activeCount">
        <el-button link :icon="List">后台任务</el-button>
      </el-badge>
    </template>

    <el-empty v-if="!taskStore.tasks.length" description="暂无后台任务" :image-size="60" />
    <div v-else class="tasks">
      <div v-for="task in taskStore.tasks" :key="task.id" class="task">
        <div class="title">
          <span>{{ task.name }}</span>
          <el-tag :type="TASK_STATUS_MAP[task.status].type" size="small">{{
            TASK_STATUS_MAP[task.status].label
          }}</el-tag>
        </div>
        <el-text v-if="task.status === 'running'" size="small" type="info">{{ TASK_STAGE_MAP[task.stage] }}</el-text>
        <el-text v-if="task.status === 'failed'" size="small" type="danger">{{ task.errorMessage }}</el-text>
        <div>
          <TaskActions :task="task" />
        </div>
      </div>
    </div>
    <el-button link type="primary" class="all" @click="handleViewAll">查看全部任务</el-button>
  </el-popover>
</template>

<script setup lang="ts">
import { TASK_STAGE_MAP, TASK_STATUS_MAP } from '@/api/task'
import TaskActions from '@/components/TaskActions.vue'
import { useTaskStore } from '@/stores/task'
import { List } from '@element-plus/icons-vue'
import { useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

const taskStore = useTaskStore()
const router = useRouter()
const popover = useTemplateRef('popover')

function handleViewAll() {
  popover.value?.hide()
  router.push({ name: 'TaskCenter' })
}
</script>

<style scoped>
.tasks {
  max-height: min(420px, 60vh);
  overflow-y: auto;
}

.all {
  width: 100%;
  margin-top: 8px;
}

.task {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.task:last-child {
  border-bottom: none;
}

.title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
