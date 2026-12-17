<template>
  <div class="toolbar">
    <span class="changed-count">已修改 {{ changedCount }} 项（相对默认值）</span>
    <el-button link type="primary" :disabled="isAllExpanded" @click="activeNames = [...allGroupKeys]"
      >全部展开</el-button
    >
    <el-button link type="primary" :disabled="!activeNames.length" @click="activeNames = []">全部收起</el-button>
    <el-button link type="primary" :disabled="!changedCount || disabled" @click="handleReset">全部恢复默认</el-button>
  </div>
  <el-form :disabled="disabled">
    <section v-for="category in categories" :key="category.name">
      <div class="category" :class="category.name">
        <el-icon class="category-icon"><component :is="category.icon" /></el-icon>
        <span class="category-label">{{ category.label }}</span>
        <span class="category-tip">{{ category.tip }}</span>
      </div>
      <el-collapse v-model="activeNames">
        <el-collapse-item v-for="group in category.groups" :key="group.key" :name="group.key">
          <template #title>
            <span class="group">{{ group.label }}</span>
            <span class="group-count">{{ group.options.length }} 项</span>
            <el-tag v-if="changedOf(group.options)" type="warning" size="small" class="group-changed">
              已修改 {{ changedOf(group.options) }}
            </el-tag>
          </template>
          <!-- 首次展开时才渲染分组，避免一次挂载全部选项。 -->
          <div v-if="renderedNames.has(group.key)" class="grid">
            <el-form-item
              v-for="option in group.options"
              :key="option.name"
              :class="{ changed: values[option.name] !== option.default }"
            >
              <!-- 图标由 scripts/gen_world_options.js 生成。 -->
              <img :src="`${ICON_BASE}${option.name}.webp`" alt="" loading="lazy" class="icon" />
              <span class="label" :title="option.label">{{ option.label }}</span>
              <el-select v-model="values[option.name]" class="select">
                <el-option
                  v-for="item in option.options"
                  :key="item.value"
                  :label="item.value === option.default ? `${item.label}（默认）` : item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
        </el-collapse-item>
      </el-collapse>
    </section>
  </el-form>
</template>

<script setup lang="ts">
import type { WorldOption } from '@/api/dst'
import { MagicStick, Setting } from '@element-plus/icons-vue'
import { computed, markRaw, ref, shallowReactive, watch } from 'vue'

const props = defineProps<{ options: WorldOption[]; disabled?: boolean }>()
const values = defineModel<Record<string, string>>({ required: true })

const ICON_BASE = `${import.meta.env.BASE_URL}world-icons/`

const CATEGORIES = [
  { name: 'worldgen', label: '世界生成', tip: '仅生成新世界时生效，已有世界需重新生成', icon: markRaw(MagicStick) },
  { name: 'settings', label: '世界选项', tip: '重启存档后生效', icon: markRaw(Setting) }
] as const

/** 不同类别允许同名分组，键需包含类别。 */
const categories = computed(() =>
  CATEGORIES.map((category) => {
    const groups: { key: string; label: string; options: WorldOption[] }[] = []
    for (const option of props.options) {
      if (option.category !== category.name) continue
      const key = `${category.name}.${option.group}`
      let group = groups.find((g) => g.key === key)
      if (!group) {
        group = { key, label: option.groupLabel, options: [] }
        groups.push(group)
      }
      group.options.push(option)
    }
    return { ...category, groups }
  }).filter((category) => category.groups.length)
)

const activeNames = ref<string[]>([])
const renderedNames = shallowReactive(new Set<string>())

watch(activeNames, (names) => names.forEach((name) => renderedNames.add(name)))

const allGroupKeys = computed(() => categories.value.flatMap((c) => c.groups.map((g) => g.key)))
const isAllExpanded = computed(() => allGroupKeys.value.every((key) => activeNames.value.includes(key)))

const changedOf = (options: WorldOption[]) => options.filter((o) => values.value[o.name] !== o.default).length
const changedCount = computed(() => changedOf(props.options))

function handleReset() {
  values.value = Object.fromEntries(props.options.map((o) => [o.name, o.default]))
}
</script>

<style scoped>
.toolbar {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: 8px;
}

.toolbar .el-button {
  margin-left: 0;
}

.changed-count {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.category {
  --category-color: var(--el-color-primary);

  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  margin: 20px 0 4px;
  cursor: default;
  user-select: none;
  background-color: var(--el-fill-color-light);
  border-left: 4px solid var(--category-color);
  border-radius: 4px;
}

.category.worldgen {
  --category-color: var(--el-color-warning);
}

.category-icon {
  font-size: 18px;
  color: var(--category-color);
}

.category-label {
  font-size: 15px;
  font-weight: 600;
}

.category-tip {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.el-collapse :deep(.el-collapse-item__header) {
  padding: 0 12px;
  transition:
    background-color 0.2s,
    color 0.2s;
}

.el-collapse :deep(.el-collapse-item__header:hover) {
  color: var(--el-color-primary);
  background-color: var(--el-fill-color-light);
}

.group {
  font-weight: 600;
}

.group-count {
  margin-left: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.group-changed {
  margin-left: 8px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  column-gap: 16px;
  padding-top: 8px;
}

.icon {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  margin-right: 8px;
  transition: transform 0.2s;
}

.label {
  width: 128px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 固定选择器宽度，避免布局变化触发大量 ResizeObserver 回调。 */
.select {
  flex-shrink: 0;
  width: 180px;
}

.grid .el-form-item {
  padding: 6px 8px;
  margin-bottom: 8px;
  border-radius: 6px;
  transition: background-color 0.2s;
}

.grid .el-form-item:hover {
  background-color: var(--el-fill-color-light);
}

.grid .el-form-item:hover .icon {
  transform: scale(1.15);
}

.el-form-item :deep(.el-form-item__content) {
  flex-wrap: nowrap;
}

.changed .label {
  font-weight: 600;
  color: var(--el-color-warning);
}
</style>
