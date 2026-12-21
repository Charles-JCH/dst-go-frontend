<template>
  <el-card shadow="hover" :body-style="{ padding: 0 }">
    <a :href="mod.url" target="_blank" rel="noopener noreferrer">
      <el-image :src="mod.img" fit="cover" lazy class="image">
        <template #error>
          <div class="image-empty">暂无图片</div>
        </template>
      </el-image>
    </a>
    <div class="info">
      <a :href="mod.url" target="_blank" rel="noopener noreferrer" class="name" :title="mod.modName">
        {{ mod.modName || `模组 ${mod.modID}` }}
      </a>
      <div class="meta">
        <span>ID：{{ mod.modID }}</span>
        <el-tag v-if="!mod.isAvailable" type="danger" size="small">已失效</el-tag>
      </div>
      <el-button v-if="mod.isAdded" type="danger" plain :loading="isLoading" @click="emit('toggle')">移除</el-button>
      <el-button v-else type="primary" :loading="isLoading" @click="emit('toggle')">添加</el-button>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import type { Mod } from '@/api/servermod'

defineProps<{
  mod: Mod
  isLoading: boolean
}>()

const emit = defineEmits<{ toggle: [] }>()
</script>

<style scoped>
.image {
  display: block;
  width: 100%;
  height: 140px;
}

.image-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
}

.info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
}

.name {
  overflow: hidden;
  font-weight: 500;
  color: var(--el-text-color-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.name:hover {
  color: var(--el-color-primary);
}

.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
