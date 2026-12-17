<template>
  <el-select v-model="serverID" :loading="isLoading">
    <el-option
      v-for="server in options"
      :key="server.id"
      :value="server.id"
      :label="server.name"
      :disabled="isDisabled(server)"
    >
      {{ server.name }}{{ isDisabled(server) ? '（未部署饥荒）' : '' }}
    </el-option>
    <template v-if="hasMore" #footer>
      <el-button link type="primary" :loading="isLoading" @click="handleLoadMore">加载更多服务器</el-button>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { getServerList, type Server } from '@/api/server'
import { usePagedOptions } from '@/composables/usePagedOptions'
import { useReactivated } from '@/composables/useReactivated'

const serverID = defineModel<number>()
const props = defineProps<{ requireDst?: boolean }>()
const isDisabled = (server: Server) => props.requireDst && !server.gameEnv.some((game) => game.code === 'dst')
const { options, isLoading, hasMore, handleLoadMore, reset } = usePagedOptions(getServerList)
reset()
useReactivated(reset)
</script>
