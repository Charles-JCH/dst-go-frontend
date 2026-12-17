<template>
  <div ref="screen" v-loading="isLoading" class="terminal" :style="{ height }" @scroll="handleScroll">
    <div v-if="!isLoading && !logs.length" class="empty">暂无日志</div>
    <div v-for="log in logs" :key="log.id" :class="['line', levelClass(log.content)]">
      <span class="time">{{ formatTime(log.createdAt) }}</span>
      <span>{{ log.content }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getTaskLogs, type TaskLog } from '@/api/task'
import { useTaskStore } from '@/stores/task'
import { nextTick, ref, useTemplateRef, watch } from 'vue'

/** 与后端日志分页的默认条数保持一致。 */
const BATCH_SIZE = 500
const BOTTOM_THRESHOLD = 24

const props = withDefaults(defineProps<{ taskID?: number; height?: string }>(), { height: '360px' })

const taskStore = useTaskStore()
const screen = useTemplateRef<HTMLDivElement>('screen')
const logs = ref<TaskLog[]>([])
const isLoading = ref(false)
/** 向上翻阅时暂停自动滚动。 */
let isFollowing = true

// 切换任务时丢弃旧响应，重连后补查缺失日志。
watch(
  [() => props.taskID, () => taskStore.connectionVersion],
  async ([id], [previousID], onCleanup) => {
    let isStale = false
    onCleanup(() => {
      isStale = true
    })
    if (id !== previousID) {
      logs.value = []
      isFollowing = true
    }
    if (!id) {
      isLoading.value = false
      return
    }
    // 分页中断时从头补查，避免实时日志的较大 ID 跳过历史记录。
    let afterID = isLoading.value ? 0 : (logs.value.at(-1)?.id ?? 0)
    isLoading.value = true
    try {
      while (true) {
        const batch = await getTaskLogs(id, afterID)
        if (isStale) return
        append(batch)
        if (batch.length < BATCH_SIZE) break
        afterID = batch[batch.length - 1]!.id
      }
    } catch {
      // 保留已加载的日志，重连后补查。
    } finally {
      if (!isStale) isLoading.value = false
    }
  },
  { immediate: true }
)

/** 历史查询与实时推送可能重叠或乱序，按 ID 合并。 */
function append(items: TaskLog[]) {
  if (!items.length) return
  if (items[0]!.id > (logs.value.at(-1)?.id ?? 0)) {
    logs.value.push(...items)
  } else {
    const ids = new Set(logs.value.map((l) => l.id))
    const added = items.filter((l) => !ids.has(l.id))
    if (!added.length) return
    logs.value = [...logs.value, ...added].sort((a, b) => a.id - b.id)
  }
  if (isFollowing) nextTick(() => screen.value?.scrollTo({ top: screen.value.scrollHeight }))
}

function handleScroll() {
  const el = screen.value
  if (el) isFollowing = el.scrollHeight - el.scrollTop - el.clientHeight < BOTTOM_THRESHOLD
}

function levelClass(content: string) {
  if (content.includes('[ERROR]')) return 'error'
  if (content.includes('[WARN]')) return 'warn'
  return ''
}

const formatTime = (value: string) => new Date(value).toLocaleTimeString('zh-CN', { hour12: false })

watch(
  () => taskStore.latestLog,
  (log) => {
    if (log && log.taskID === props.taskID) append([log])
  }
)
</script>

<style scoped>
.terminal {
  overflow-y: auto;
  padding: 8px 12px;
  border-radius: 4px;
  background-color: #1e1e1e;
  color: #d4d4d4;
  font-family: var(--el-font-family-mono, Consolas, monospace);
  font-size: 13px;
  line-height: 1.6;
}

.line {
  display: flex;
  gap: 12px;
  white-space: pre-wrap;
  word-break: break-all;
}

.time {
  flex-shrink: 0;
  color: #6a9955;
}

.warn {
  color: #dcdcaa;
}

.error {
  color: #f48771;
}

.empty {
  color: #808080;
}
</style>
