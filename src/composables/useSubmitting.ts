import { reactive } from 'vue'

/** 同一资源禁止重复提交，其他行仍可操作。 */
export function useSubmitting() {
  const pending = reactive(new Map<number, string>())
  async function submit(id: number, action: string, run: () => Promise<void>) {
    if (pending.has(id)) return
    pending.set(id, action)
    try {
      await run()
    } catch {
      // 取消确认时无需提示，请求错误由请求层处理。
    } finally {
      pending.delete(id)
    }
  }
  return { pending, submit }
}
