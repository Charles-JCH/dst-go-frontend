import { useReactivated } from '@/composables/useReactivated'
import type { PageParams, PageResult } from '@/types/api'
import { onMounted, reactive, ref, type Ref } from 'vue'

export function usePageList<T>(fetchList: (params: PageParams) => Promise<PageResult<T>>, canRefreshOnActivate = true) {
  const list = ref([]) as Ref<T[]>
  const total = ref(0)
  const isLoading = ref(false)
  const query = reactive<PageParams>({ page: 1, pageSize: 20 })

  let seq = 0 // 仅接收最近一次翻页请求的结果

  async function load() {
    const current = ++seq
    isLoading.value = true
    try {
      const res = await fetchList({ ...query })
      if (current !== seq) return
      const lastPage = Math.max(1, Math.ceil(res.total / query.pageSize))
      if (query.page > lastPage) {
        query.page = lastPage
        await load()
        return
      }
      list.value = res.list
      total.value = res.total
    } catch {
      // 刷新失败时保留上次列表。
    } finally {
      if (current === seq) isLoading.value = false
    }
  }

  onMounted(load)
  if (canRefreshOnActivate) useReactivated(load)

  return { list, total, isLoading, query, load }
}
