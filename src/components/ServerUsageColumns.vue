<template>
  <el-table-column label="CPU" width="120">
    <template #default="{ row }: { row: Server }">
      <UsageBar
        :text="`${row.cpu || '-'} 核${row.metrics ? ` · ${row.metrics.cpuPercent.toFixed(0)}%` : ''}`"
        :percent="row.metrics?.cpuPercent ?? null"
      />
    </template>
  </el-table-column>
  <el-table-column label="内存" width="160">
    <template #default="{ row }: { row: Server }">
      <UsageBar
        :text="row.metrics ? formatUsage(row.metrics.ramUsed, row.ram) : formatBytes(row.ram)"
        :percent="row.metrics ? toPercent(row.metrics.ramUsed, row.ram) : null"
      />
    </template>
  </el-table-column>
  <el-table-column label="磁盘" width="160">
    <template #default="{ row }: { row: Server }">
      <UsageBar
        :text="row.metrics ? formatUsage(row.metrics.diskUsed, row.disk) : formatBytes(row.disk)"
        :percent="row.metrics ? toPercent(row.metrics.diskUsed, row.disk) : null"
      />
    </template>
  </el-table-column>
</template>

<script setup lang="ts">
import type { Server } from '@/api/server'
import UsageBar from '@/components/UsageBar.vue'
import { formatBytes, formatUsage, toPercent } from '@/utils/format'
</script>
