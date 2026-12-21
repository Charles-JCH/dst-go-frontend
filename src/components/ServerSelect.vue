<template>
  <el-select v-model="serverID" :loading="isLoading" no-data-text="暂无服务器">
    <el-option
      v-for="server in servers"
      :key="server.id"
      :value="server.id"
      :label="server.name"
      :disabled="isDisabled(server)"
    >
      {{ server.name }}{{ isDisabled(server) ? '（未部署饥荒）' : '' }}
    </el-option>
    <template v-if="hasMore" #footer>
      <el-button link type="primary" :loading="isLoading" @click="options.length ? handleLoadMore() : loadServers()">
        {{ options.length ? '加载更多服务器' : '重新加载服务器' }}
      </el-button>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { getServer, getServerList, type Server } from '@/api/server'
import { usePagedOptions } from '@/composables/usePagedOptions'
import { useReactivated } from '@/composables/useReactivated'
import { computed, onDeactivated, onScopeDispose, ref } from 'vue'

const serverID = defineModel<number>()
const props = defineProps<{ requireDst?: boolean }>()
const emit = defineEmits<{ loaded: [available: Server[], hasMore: boolean] }>()
const isDisabled = (server: Server) => props.requireDst && !server.gameEnv.some((game) => game.code === 'dst')
const { options, isLoading, hasMore, handleLoadMore, reset } = usePagedOptions(getServerList)
const pinned = ref<Server>()
const servers = computed(() => {
  const current = pinned.value
  return current && !options.value.some((s) => s.id === current.id) ? [current, ...options.value] : options.value
})

let version = 0
async function loadServers() {
  const current = ++version
  if (!(await reset()) || current !== version) return
  const id = serverID.value
  pinned.value = undefined
  // 详情页带入的服务器可能不在首页。
  if (id && hasMore.value && !options.value.some((s) => s.id === id)) {
    const server = await getServer(id).catch(() => undefined)
    if (current !== version) return
    if (id === serverID.value) pinned.value = server
  }
  emit(
    'loaded',
    servers.value.filter((s) => !isDisabled(s)),
    hasMore.value
  )
}

loadServers()
useReactivated(loadServers)
onDeactivated(() => version++)
onScopeDispose(() => version++)
</script>
