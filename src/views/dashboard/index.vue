<template>
  <div class="dashboard">
    <div class="summary">
      <button v-for="card in cards" :key="card.label" type="button" class="stat" @click="card.open">
        <span class="label">{{ card.label }}</span>
        <el-icon class="icon" :style="{ color: card.color }"><component :is="card.icon" /></el-icon>
        <strong>{{ card.value ?? '—' }}</strong>
        <span class="hint">{{ card.hint }}</span>
      </button>
    </div>
    <el-card>
      <template #header>
        <div class="header">
          <span>监控总览</span>
          <el-button link type="primary" :icon="Refresh" :loading="isLoading || isRefreshing" @click="handleRefresh"
            >刷新</el-button
          >
        </div>
      </template>
      <el-table v-loading="isLoading" :data="list" row-key="id">
        <el-table-column label="云服务器" min-width="142" show-overflow-tooltip>
          <template #default="{ row }: { row: Server }">
            <el-button link type="primary" @click="router.push({ name: 'ServerDetail', params: { id: row.id } })">
              {{ row.name }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="Agent" width="88">
          <template #default="{ row }: { row: Server }">
            <el-tag :type="row.isAgentOnline ? 'success' : 'info'">{{ row.isAgentOnline ? '在线' : '离线' }}</el-tag>
          </template>
        </el-table-column>
        <ServerUsageColumns />
        <el-table-column label="网络接收 / 发送" min-width="178">
          <template #default="{ row }: { row: Server }">
            {{ row.metrics ? `${formatRate(row.metrics.netRx)} / ${formatRate(row.metrics.netTx)}` : '—' }}
          </template>
        </el-table-column>
        <template #empty>
          <el-empty v-if="!isLoading" :image-size="68" description="添加云服务器后，在这里查看运行状态">
            <el-button type="primary" @click="router.push('/server')">前往云服务器</el-button>
          </el-empty>
        </template>
      </el-table>
      <el-pagination
        v-if="total > query.pageSize"
        v-model:current-page="query.page"
        :page-size="query.pageSize"
        :total="total"
        class="pagination"
        layout="total, prev, pager, next"
        @change="load"
      />
    </el-card>
    <RecentTasks ref="recent" />
  </div>
</template>

<script setup lang="ts">
import { getDashboard, type Dashboard } from '@/api/dashboard'
import { getServerList, type Server } from '@/api/server'
import RecentTasks from '@/components/RecentTasks.vue'
import ServerUsageColumns from '@/components/ServerUsageColumns.vue'
import { usePageList } from '@/composables/usePageList'
import { useServerEvents } from '@/composables/useServerEvents'
import { useTaskRefresh } from '@/composables/useTaskRefresh'
import { useTaskStore } from '@/stores/task'
import { formatRate } from '@/utils/format'
import { FolderOpened, List, Monitor, Refresh, Warning } from '@element-plus/icons-vue'
import { useDebounceFn, useDocumentVisibility, useIntervalFn } from '@vueuse/core'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const store = useTaskStore()
const visibility = useDocumentVisibility()
const stats = ref<Dashboard>()
const isRefreshing = ref(false)
const recent = useTemplateRef('recent')
const { list, total, query, isLoading, load } = usePageList(getServerList)
query.pageSize = 5

const cards = computed(() => {
  const s = stats.value
  return [
    {
      label: '云服务器',
      icon: Monitor,
      color: 'var(--el-color-primary)',
      value: s?.serverCount,
      hint: s ? `在线 ${s.onlineServerCount} · 离线 ${s.serverCount - s.onlineServerCount}` : '—',
      open: () => router.push('/server')
    },
    {
      label: '存档',
      icon: FolderOpened,
      color: 'var(--el-color-success)',
      value: s?.dstCount,
      hint: s ? `运行中 ${s.runningDstCount} · 已停止 ${s.dstCount - s.runningDstCount}` : '—',
      open: () => router.push('/dst')
    },
    {
      label: '执行中任务',
      icon: List,
      color: 'var(--el-color-warning)',
      value: s?.runningTaskCount,
      hint: s ? `另有 ${s.pendingTaskCount} 个待执行` : '—',
      open: () => router.push({ name: 'TaskCenter', query: { status: 'running' } })
    },
    {
      label: '失败任务',
      icon: Warning,
      color: s?.failedTaskCount ? 'var(--el-color-danger)' : 'var(--el-text-color-secondary)',
      value: s?.failedTaskCount,
      hint: '近 24 小时创建',
      open: () =>
        router.push({
          name: 'TaskCenter',
          query: { status: 'failed', createdFrom: s?.failedTaskFrom, createdBefore: s?.failedTaskBefore }
        })
    }
  ]
})

let seq = 0
async function loadStats() {
  if (visibility.value !== 'visible') return
  const current = ++seq
  isRefreshing.value = true
  try {
    const data = await getDashboard()
    if (current === seq) stats.value = data
  } catch {
    // 刷新失败时保留上次的统计。
  } finally {
    if (current === seq) isRefreshing.value = false
  }
}

function handleRefresh() {
  loadStats()
  load()
  recent.value?.refresh()
}

// 近 24 小时的失败数即使没有任务事件也会变化。
const { pause, resume } = useIntervalFn(loadStats, 60_000, { immediate: false, immediateCallback: true })
watch(visibility, (state) => (state === 'visible' ? resume() : pause()), { immediate: true })
useServerEvents((id) => list.value.find((s) => s.id === id))
useTaskRefresh(loadStats)
watch(() => store.agentStatus, useDebounceFn(loadStats, 250, { maxWait: 1000 }))
watch(() => store.connectionVersion, load)
</script>

<style scoped>
.dashboard {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}

.summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 16px;
}

.stat {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 6px;
  padding: 16px 20px;
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color);
  text-align: left;
  font: inherit;
  color: var(--el-text-color-primary);
  cursor: pointer;
}

.stat:hover {
  border-color: var(--el-color-primary);
}

.stat strong {
  font-size: 28px;
  font-variant-numeric: tabular-nums;
}

.label {
  font-size: 14px;
}

.hint {
  grid-column: 1 / -1;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.icon {
  font-size: 21px;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pagination {
  justify-content: flex-end;
  margin-top: 12px;
}
</style>
