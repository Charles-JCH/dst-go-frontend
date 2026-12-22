<template>
  <div class="sidebar">
    <div class="logo">
      <img v-if="isCollapsed" :src="logoFold" alt="DST" class="fold" />
      <img v-else :src="logoExpand" alt="饥荒服务器面板" class="expand" />
    </div>
    <el-menu
      router
      :default-active="route.matched[1]?.path"
      :collapse="isCollapsed"
      :collapse-transition="false"
      class="menu"
    >
      <el-menu-item v-for="item in menus" :key="item.path" :index="`/${item.path}`">
        <img v-if="item.meta?.icon" :src="item.meta.icon" :alt="isCollapsed ? item.meta.title : ''" class="menu-icon" />
        <template #title>{{ item.meta?.title }}</template>
      </el-menu-item>
    </el-menu>
    <img v-if="!isCollapsed" :src="sideImage" alt="" class="side-image" />
  </div>
</template>

<script setup lang="ts">
import logoExpand from '@/assets/images/logos/logo_expand.webp'
import logoFold from '@/assets/images/logos/logo_fold.webp'
import sideImage from '@/assets/images/decorations/side.webp'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

defineProps<{ isCollapsed: boolean }>()

const route = useRoute()
const router = useRouter()

const menus = computed(
  () => router.options.routes.find((r) => r.path === '/')?.children?.filter((r) => !r.meta?.hidden) ?? []
)
</script>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.logo {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60px;
}

.expand {
  height: 50px;
}

.fold {
  height: 40px;
}

/* 折叠过渡时避免文字换行和横向滚动。 */
.menu {
  --el-menu-icon-width: 36px;
  --el-menu-base-level-padding: 14px;
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
  white-space: nowrap;
  border-right: none;
}

.el-menu-item {
  gap: 12px;
}

.el-menu-item.is-active {
  background-color: var(--el-menu-hover-bg-color);
  box-shadow: inset 3px 0 var(--el-menu-active-color);
}

.menu-icon {
  width: var(--el-menu-icon-width);
  height: var(--el-menu-icon-width);
}

.side-image {
  flex-shrink: 0;
  width: 160px;
  margin: 12px auto 16px;
  pointer-events: none;
  user-select: none;
}

/* 高度不足时优先保留菜单空间。 */
@media (max-height: 600px) {
  .side-image {
    display: none;
  }
}
</style>
