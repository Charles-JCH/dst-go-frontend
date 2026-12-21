export function formatBytes(bytes: number): string {
  if (!bytes) return '-'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${+(bytes / 1024 ** i).toFixed(1)} ${units[i]}`
}

export function formatDateTime(value: string): string {
  if (!value) return '-'
  const d = new Date(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return '不足 1 秒'
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds} 秒`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} 分 ${seconds % 60} 秒`
  return `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分`
}

export function formatRate(bytesPerSecond: number): string {
  return bytesPerSecond ? `${formatBytes(bytesPerSecond)}/s` : '0 B/s'
}

export function formatUsage(used: number, total: number): string {
  return `${formatBytes(used)} / ${formatBytes(total)}`
}

export function toPercent(used: number, total: number): number | null {
  return total ? Math.min((used / total) * 100, 100) : null
}
