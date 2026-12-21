import { http } from '@/utils/request'

export interface Dashboard {
  serverCount: number
  onlineServerCount: number
  dstCount: number
  runningDstCount: number
  pendingTaskCount: number
  runningTaskCount: number
  failedTaskCount: number
  failedTaskFrom: string
  failedTaskBefore: string
}

export const getDashboard = () => http.get<Dashboard>('/dashboard')
