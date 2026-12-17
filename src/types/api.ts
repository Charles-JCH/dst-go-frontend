export interface ApiResponse<T = unknown> {
  code: number
  msg: string
  data: T
  traceID?: string
}

/** 页码从 1 开始。 */
export interface PageParams {
  page: number
  pageSize: number
}

export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
