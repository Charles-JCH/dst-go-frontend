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
      <div class="toolbar">
        <el-radio-group
          :model-value="filters.status ?? ''"
          @change="handleFilter({ status: $event ? String($event) : undefined })"
        >
          <el-radio-button value="">全部任务</el-radio-button>
          <el-radio-button v-for="(item, status) in TASK_STATUS_MAP" :key="status" :value="status">
            {{ item.label }}
          </el-radio-button>
        </el-radio-group>
        <el-button :icon="Refresh" :loading="isLoading" @click="load">刷新</el-button>
      </div>
      <div class="filters">
        <el-select
          :model-value="filters.type"
          placeholder="全部类型"
          clearable
          @change="handleFilter({ type: $event })"
        >
          <el-option v-for="(label, type) in TASK_TYPE_MAP" :key="type" :label="label" :value="type" />
        </el-select>
        <el-select
          :model-value="filters.resourceType"
          placeholder="全部资源"
          clearable
          @change="handleFilter({ resourceType: $event, resourceID: undefined })"
        >
          <el-option label="服务器" value="server" />
          <el-option label="存档" value="dst" />
        </el-select>
        <ServerSelect
          v-if="filters.resourceType === 'server'"
          :model-value="filters.resourceID"
          placeholder="全部服务器"
          filterable
          clearable
          @change="handleFilter({ resourceID: $event })"
        />
        <el-select
          v-else-if="filters.resourceType === 'dst'"
          :model-value="filters.resourceID"
          placeholder="全部存档"
          filterable
          clearable
          :loading="isDstLoading"
          @change="handleFilter({ resourceID: $event })"
        >
          <el-option v-if="pinnedDst" :value="pinnedDst.id" :label="pinnedDst.name" />
          <el-option v-for="dst in dsts" :key="dst.id" :label="`${dst.serverName} · ${dst.name}`" :value="dst.id" />
          <template v-if="hasMore" #footer>
            <el-button link type="primary" :loading="isDstLoading" @click="handleLoadMore">加载更多存档</el-button>
          </template>
        </el-select>
        <el-date-picker
          :model-value="dateRange"
          type="datetimerange"
          format="YYYY-MM-DD HH:mm"
          :default-time="DEFAULT_TIME"
          start-placeholder="创建开始时间"
          end-placeholder="创建结束时间"
          range-separator="至"
          @update:model-value="handleDateChange"
        />
        <el-button @click="router.replace({ name: 'TaskCenter' })">重置</el-button>
      </div>
    </template>
    <TaskColumns />
  </PageTable>
</template>

<script setup lang="ts">
import { getDstList } from '@/api/dst'
import { getTaskList, TASK_STATUS_MAP, TASK_TYPE_MAP, type TaskListParams, type TaskStatus } from '@/api/task'
import PageTable from '@/components/PageTable.vue'
import ServerSelect from '@/components/ServerSelect.vue'
import TaskColumns from '@/components/TaskColumns.vue'
import { usePageList } from '@/composables/usePageList'
import { usePagedOptions } from '@/composables/usePagedOptions'
import { useTaskRefresh } from '@/composables/useTaskRefresh'
import { Refresh } from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'

const DEFAULT_TIME: [Date, Date] = [new Date(2000, 0, 1), new Date(2000, 0, 1, 23, 59, 59)]
const route = useRoute()
const router = useRouter()
const filters = ref(readFilters())
const { list, query, total, isLoading, load } = usePageList(
  (params) => getTaskList({ ...params, ...filters.value }),
  false
)
const { options: dsts, isLoading: isDstLoading, hasMore, handleLoadMore, reset } = usePagedOptions(getDstList)
const pinnedDst = computed(() => {
  const id = filters.value.resourceID
  if (!id || dsts.value.some((dst) => dst.id === id)) return
  const row = list.value.find((task) => task.resourceType === 'dst' && task.resourceID === id)
  return { id, name: row?.resourceName || `存档 #${id}` }
})
const dateRange = computed(() => {
  const { createdFrom, createdBefore } = filters.value
  return createdFrom && createdBefore ? [new Date(createdFrom), new Date(Date.parse(createdBefore) - 1000)] : null
})

function readFilters(): Omit<TaskListParams, 'page' | 'pageSize'> {
  const { status, type, resourceType, resourceID, createdFrom, createdBefore } = route.query
  const filters: Omit<TaskListParams, 'page' | 'pageSize'> = {}
  if (typeof status === 'string' && Object.hasOwn(TASK_STATUS_MAP, status)) filters.status = status as TaskStatus
  if (typeof type === 'string' && Object.hasOwn(TASK_TYPE_MAP, type)) filters.type = type
  if (resourceType === 'server' || resourceType === 'dst') {
    filters.resourceType = resourceType
    if (Number.isSafeInteger(Number(resourceID)) && Number(resourceID) > 0) filters.resourceID = Number(resourceID)
  }
  if (
    typeof createdFrom === 'string' &&
    typeof createdBefore === 'string' &&
    Date.parse(createdFrom) < Date.parse(createdBefore)
  ) {
    filters.createdFrom = new Date(createdFrom).toISOString()
    filters.createdBefore = new Date(createdBefore).toISOString()
  }
  return filters
}

function handleFilter(changes: LocationQueryRaw) {
  router.replace({ name: 'TaskCenter', query: { ...filters.value, ...changes } })
}

function handleDateChange(range: Date[] | null) {
  handleFilter({
    createdFrom: range?.[0]?.toISOString(),
    createdBefore: range?.[1] ? new Date(range[1].getTime() + 1000).toISOString() : undefined
  })
}

// 各入口共用 URL 筛选条件，返回同一列表时保留页码。
let lastPath = route.fullPath
watch(
  () => route.fullPath,
  (path) => {
    if (route.name !== 'TaskCenter') return
    if (path !== lastPath) {
      filters.value = readFilters()
      query.page = 1
      list.value = []
      total.value = 0
      lastPath = path
    }
    load()
  }
)
watch(
  () => route.name === 'TaskCenter' && route.query.resourceType === 'dst',
  (isDstFilterActive) => {
    if (isDstFilterActive) reset()
  },
  { immediate: true }
)
useTaskRefresh(load)
</script>

<style scoped>
.toolbar,
.filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.toolbar {
  justify-content: space-between;
  margin-bottom: 16px;
}
.filters .el-select {
  width: 168px;
}
.filters :deep(.el-date-editor) {
  flex: 0 1 360px;
}
</style>
