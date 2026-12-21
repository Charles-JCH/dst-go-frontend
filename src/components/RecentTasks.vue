<template>
  <el-card>
    <template #header>
      <div class="header">
        <span>最近任务</span>
        <el-button link type="primary" @click="router.push({ name: 'TaskCenter', query: scope })"
          >查看全部任务</el-button
        >
      </div>
    </template>
    <el-table v-loading="isLoading" :data="list" row-key="id" empty-text="暂无任务">
      <TaskColumns :is-resource-hidden="!!serverID" />
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { getTaskList } from '@/api/task'
import TaskColumns from '@/components/TaskColumns.vue'
import { usePageList } from '@/composables/usePageList'
import { useTaskRefresh } from '@/composables/useTaskRefresh'
import { useRouter } from 'vue-router'

const { serverID } = defineProps<{ serverID?: number }>()
const router = useRouter()
const scope = serverID ? { resourceType: 'server' as const, resourceID: serverID } : {}
const { list, isLoading, load } = usePageList(() => getTaskList({ page: 1, pageSize: 5, ...scope }))
useTaskRefresh(load, serverID)
defineExpose({ refresh: load })
</script>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
