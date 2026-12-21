import { useTaskStore } from '@/stores/task'
import { useDebounceFn } from '@vueuse/core'
import { onActivated, onDeactivated, onScopeDispose, watch } from 'vue'

/** 合并连续任务推送，重连时补查当前页，缓存页面离开后暂停。 */
export function useTaskRefresh(load: () => void, serverID?: number) {
  const store = useTaskStore()
  let isActive = true
  const refresh = useDebounceFn(
    () => {
      if (isActive) load()
    },
    250,
    { maxWait: 1000 }
  )
  watch(
    () => store.latest,
    (task) => {
      if (!isActive || !task) return
      if (!serverID || (task.resourceType === 'server' && task.resourceID === serverID)) refresh()
    }
  )
  watch(() => store.connectionVersion, refresh)
  onActivated(() => {
    isActive = true
  })
  onDeactivated(() => {
    isActive = false
  })
  onScopeDispose(() => {
    isActive = false
  })
}
