<template>
  <el-form-item label="名称" prop="name">
    <el-input v-model="info.name" maxlength="64" placeholder="大厅中显示的房间名" />
  </el-form-item>
  <el-form-item label="描述" prop="description">
    <el-input v-model="info.description" maxlength="255" show-word-limit />
  </el-form-item>
  <el-form-item label="最大人数" prop="maxPlayers">
    <el-input-number v-model="info.maxPlayers" :min="1" :max="64" controls-position="right" />
  </el-form-item>
  <el-form-item label="模组" prop="mods">
    <el-select
      v-model="info.mods"
      multiple
      filterable
      clearable
      :loading="isLoading"
      :reserve-keyword="false"
      placeholder="选择要启用的模组"
      no-data-text="服务器还没有添加模组"
    >
      <el-option
        v-for="mod in options"
        :key="mod.modID"
        :label="mod.modName || mod.modID"
        :value="mod.modID"
        :disabled="!mod.isAvailable && !info.mods.includes(mod.modID)"
      >
        {{ mod.modName || '未知模组' }}（{{ mod.modID }}）
        <span v-if="!mod.isAvailable">已失效</span>
      </el-option>
      <template v-if="hasMore" #footer>
        <el-button link type="primary" :loading="isLoading" @click="handleLoadMore">加载更多模组</el-button>
      </template>
    </el-select>
    <div class="hint">
      只能启用本服务器已添加的模组。
      <router-link
        :to="{ name: 'ServerMods', params: { id: serverID, gameCode: 'dst' } }"
        target="_blank"
        rel="noopener"
        @click="shouldRefresh = true"
      >
        打开模组管理
      </router-link>
    </div>
  </el-form-item>
</template>

<script setup lang="ts">
import type { DstInfo } from '@/api/dst'
import { getServerMods } from '@/api/servermod'
import { usePagedOptions } from '@/composables/usePagedOptions'
import { useEventListener } from '@vueuse/core'
import { ref, watch } from 'vue'

const props = defineProps<{
  serverID: number
}>()
const info = defineModel<DstInfo>({ required: true })

const { options, isLoading, hasMore, handleLoadMore, reset } = usePagedOptions((params) =>
  getServerMods(props.serverID, 'dst', params)
)
watch(() => props.serverID, reset, { immediate: true })

const shouldRefresh = ref(false)
useEventListener(window, 'focus', () => {
  if (shouldRefresh.value) {
    shouldRefresh.value = false
    reset()
  }
})
</script>

<style scoped>
.hint {
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.hint a {
  color: var(--el-color-primary);
}
</style>
