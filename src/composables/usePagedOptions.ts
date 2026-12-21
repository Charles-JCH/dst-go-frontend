import type { PageParams, PageResult } from '@/types/api'
import { ref, shallowRef } from 'vue'

/** 切换数据源后忽略旧请求的响应。 */
export function usePagedOptions<T>(fetchPage: (params: PageParams) => Promise<PageResult<T>>) {
  const options = shallowRef<T[]>([])
  const isLoading = ref(false)
  const hasMore = ref(false)
  let page = 0
  let version = 0

  function reset() {
    version++
    options.value = []
    page = 0
    isLoading.value = false
    hasMore.value = true
    return handleLoadMore()
  }
  async function handleLoadMore() {
    if (isLoading.value || !hasMore.value) return
    const current = version
    isLoading.value = true
    try {
      const res = await fetchPage({ page: page + 1, pageSize: 50 })
      if (current !== version) return
      options.value = options.value.concat(res.list)
      page = res.page
      hasMore.value = page * res.pageSize < res.total
      return true
    } catch {
      // 保留页码，下次仍请求当前缺失页。
    } finally {
      if (current === version) isLoading.value = false
    }
  }
  return { options, isLoading, hasMore, handleLoadMore, reset }
}
