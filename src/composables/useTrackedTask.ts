import type { Task } from '@/api/task'
import { useTaskStore } from '@/stores/task'
import { shallowRef, watch } from 'vue'

/** 弹窗仅跟踪当前任务，任务移出列表后仍保留结果。 */
export function useTrackedTask() {
  const store = useTaskStore()
  const task = shallowRef<Task>()

  function track(created: Task) {
    task.value = store.upsert(created, task.value?.id)
  }

  watch(
    () => store.tasks.find((t) => t.id === task.value?.id),
    (current) => {
      if (current) task.value = current
    }
  )

  return { task, track }
}
