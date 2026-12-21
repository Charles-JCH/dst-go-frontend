<template>
  <el-container class="layout">
    <el-aside :width="isCollapsed ? '64px' : '200px'">
      <AppSidebar :is-collapsed="isCollapsed" />
    </el-aside>
    <el-container>
      <el-header>
        <AppHeader v-model:is-collapsed="isCollapsed" />
      </el-header>
      <el-main>
        <AppMain />
      </el-main>
      <el-footer height="40px" class="footer">
        Copyright &copy; {{ new Date().getFullYear() }} 饥荒服务器管理平台
      </el-footer>
    </el-container>
  </el-container>
  <TaskLogDialog v-model="taskStore.logTask" />
</template>

<script setup lang="ts">
import TaskLogDialog from '@/components/TaskLogDialog.vue'
import { useTaskStore } from '@/stores/task'
import { onMounted, onUnmounted, ref } from 'vue'
import AppHeader from './components/AppHeader.vue'
import AppMain from './components/AppMain.vue'
import AppSidebar from './components/AppSidebar.vue'

const isCollapsed = ref(false)
const taskStore = useTaskStore()

onMounted(taskStore.connect)
onUnmounted(taskStore.disconnect)
</script>

<style scoped>
.layout {
  height: 100%;
}

/* 禁用宽度过渡，避免复杂表单逐帧重排。 */
.el-aside {
  overflow: hidden;
  background-color: var(--el-bg-color);
  border-right: 1px solid var(--el-border-color-light);
}

.el-header {
  background-color: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-light);
}

.footer {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
