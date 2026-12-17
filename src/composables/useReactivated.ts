import { onActivated } from 'vue'

/** 跳过首次激活，避免与 onMounted 重复加载。 */
export function useReactivated(fn: () => void) {
  let isFirstActivation = true
  onActivated(() => {
    if (isFirstActivation) {
      isFirstActivation = false
      return
    }
    fn()
  })
}
