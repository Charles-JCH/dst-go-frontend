<template>
  <el-card>
    <template #header>
      <div class="toolbar">
        <span>服务器</span>
        <ServerSelect
          :model-value="serverID"
          require-dst
          filterable
          placeholder="请选择服务器"
          class="server-select"
          @loaded="handleServersLoaded"
          @change="handleServerChange"
        />
      </div>
    </template>
    <ModLibrary
      v-if="hasServers && serverID"
      ref="library"
      :key="`${serverID}-${gameCode}`"
      :serverID="serverID"
      :game-code="gameCode"
    />
    <el-empty v-else-if="hasServers" description="请在上方选择服务器，查看模组库和创意工坊" />
    <el-empty v-else-if="hasServers === false" description="还没有部署饥荒的服务器">
      <el-button @click="router.push({ name: 'ServerList' })">前往云服务器</el-button>
    </el-empty>
  </el-card>
</template>

<script setup lang="ts">
import type { Server } from '@/api/server'
import ServerSelect from '@/components/ServerSelect.vue'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import ModLibrary from './components/ModLibrary.vue'

const props = defineProps<{ id?: string; gameCode?: string }>()
const router = useRouter()
const serverID = ref<number>()
const hasServers = ref<boolean>()
const library = useTemplateRef('library')
const gameCode = computed(() => props.gameCode || 'dst')

// 从详情进入时定位到指定服务器，从侧栏返回时保留上次选择。
watch(
  () => props.id,
  (id) => {
    if (id) serverID.value = Number(id)
  },
  { immediate: true }
)

function handleServersLoaded(available: Server[], hasMore: boolean) {
  if (router.currentRoute.value.name !== 'ServerMods') return
  hasServers.value = hasMore || available.length > 0
  const id = serverID.value
  const onlyServer = !hasMore && available.length === 1 ? available[0] : undefined
  const selected = id ? available.find((s) => s.id === id) : onlyServer
  // 切换服务器时由新组件加载，返回原服务器时再刷新缓存的列表。
  if (selected && selected.id === id) library.value?.refresh()
  serverID.value = selected?.id
  if (props.id && !selected) router.replace('/mods')
}

function handleServerChange(id: number) {
  router.replace({ name: 'ServerMods', params: { id, gameCode: gameCode.value } })
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.server-select {
  width: 260px;
  max-width: 75%;
}
</style>
