<template>
  <div>
    <el-alert
      type="info"
      show-icon
      :closable="false"
      title="添加后，模组会保存在当前服务器的模组库中。在存档中启用并保存后，重启存档即可自动下载。"
      class="tip"
    />

    <el-tabs v-model="activeTab">
      <el-tab-pane label="已添加" name="added">
        <el-form ref="addForm" :model="manual" inline @submit.prevent="handleAddByID">
          <el-form-item prop="modID" :rules="modIDRules">
            <el-input
              v-model.trim="manual.modID"
              placeholder="创意工坊模组 ID"
              maxlength="20"
              clearable
              :disabled="isAddingByID"
            />
          </el-form-item>
          <el-form-item>
            <el-button native-type="submit" type="primary" :loading="isAddingByID">按 ID 添加</el-button>
          </el-form-item>
        </el-form>
        <div v-loading="isAddedLoading" class="pane">
          <div v-if="added.length" class="grid">
            <ModCard
              v-for="mod in added"
              :key="mod.modID"
              :mod="mod"
              :is-loading="busyIDs.includes(mod.modID)"
              @toggle="handleToggle(mod)"
            />
          </div>
          <el-empty v-else-if="!isAddedLoading" description="这台服务器还没有添加模组">
            <el-button type="primary" @click="activeTab = 'workshop'">浏览创意工坊</el-button>
          </el-empty>
        </div>
        <el-pagination
          v-if="total > page.pageSize"
          v-model:current-page="page.page"
          :page-size="page.pageSize"
          :total="total"
          background
          layout="total, prev, pager, next"
          class="more"
          @change="loadAdded"
        />
      </el-tab-pane>

      <el-tab-pane label="创意工坊" name="workshop">
        <div class="search">
          <el-input
            v-model="query.keyword"
            clearable
            maxlength="64"
            placeholder="搜索模组名称"
            class="keyword"
            @keyup.enter="handleSearch"
            @clear="handleSearch"
          />
          <el-select v-model="query.sort" class="sort" @change="handleSearch">
            <el-option v-for="item in SORT_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-button type="primary" :icon="Search" :loading="isSearching" @click="handleSearch">搜索</el-button>
        </div>

        <div v-loading="isSearching" class="pane">
          <div v-if="results.length" class="grid">
            <ModCard
              v-for="mod in results"
              :key="mod.modID"
              :mod="mod"
              :is-loading="busyIDs.includes(mod.modID)"
              @toggle="handleToggle(mod)"
            />
          </div>
          <el-empty v-else-if="!isSearching" description="没有找到模组" />
        </div>
        <div v-if="nextCursor" class="more">
          <el-button :loading="isSearching" @click="handleLoadMore">加载更多</el-button>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { addMod, getServerMods, removeMod, searchMods, type Mod, type ModSort } from '@/api/servermod'
import { usePageList } from '@/composables/usePageList'
import { modIDRules } from '@/utils/validate'
import type { FormInstance } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import ModCard from './ModCard.vue'

const SORT_OPTIONS: { value: ModSort; label: string }[] = [
  { value: 'popular', label: '订阅最多' },
  { value: 'trend', label: '近期热门' },
  { value: 'recent', label: '最新发布' },
  { value: 'updated', label: '最近更新' },
  { value: 'vote', label: '评分最高' }
]
const PAGE_SIZE = 24

const { serverID, gameCode } = defineProps<{ serverID: number; gameCode: string }>()
const activeTab = ref('added')

const {
  list: added,
  total,
  query: page,
  isLoading: isAddedLoading,
  load: loadAdded
} = usePageList((params) => getServerMods(serverID, gameCode, params), false)
defineExpose({ refresh: loadAdded })

const addForm = ref<FormInstance>()
const manual = reactive({ modID: '' })
const isAddingByID = computed(() => busyIDs.value.includes(manual.modID))

// 新搜索使旧请求失效，避免旧结果覆盖当前列表。
const query = reactive({ keyword: '', sort: 'popular' as ModSort })
const results = ref<Mod[]>([])
const nextCursor = ref('')
const isSearching = ref(false)
let isSearched = false
let seq = 0
let lastSearch = { ...query }

const busyIDs = ref<string[]>([])
let isUnmounted = false
onUnmounted(() => {
  isUnmounted = true
})

async function handleAddByID() {
  if (isAddingByID.value || !(await addForm.value?.validate().catch(() => false))) return
  await changeMod(manual.modID, true)
}

async function loadResults(isAppend: boolean) {
  const current = ++seq
  isSearching.value = true
  try {
    const res = await searchMods(serverID, gameCode, {
      keyword: lastSearch.keyword.trim(),
      sort: lastSearch.sort,
      cursor: isAppend ? nextCursor.value : '',
      pageSize: PAGE_SIZE
    })
    if (current !== seq) return
    results.value = isAppend ? [...results.value, ...res.list] : res.list
    nextCursor.value = res.nextCursor
  } catch {
    // 保留已有结果和分页游标。
  } finally {
    if (current === seq) isSearching.value = false
  }
}

function handleSearch() {
  lastSearch = { ...query }
  isSearched = true
  loadResults(false)
}

function handleLoadMore() {
  loadResults(true)
}

// 首次切换时加载，后续保留搜索结果。
watch(activeTab, (name) => {
  if (name === 'workshop' && !isSearched) handleSearch()
})

function handleToggle(mod: Mod) {
  changeMod(mod.modID, !mod.isAdded)
}

async function changeMod(modID: string, isAdding: boolean) {
  if (busyIDs.value.includes(modID)) return
  busyIDs.value.push(modID)
  try {
    if (isAdding) {
      await addMod(serverID, gameCode, modID)
      if (manual.modID === modID) addForm.value?.resetFields()
    } else {
      await removeMod(serverID, gameCode, modID)
    }
    if (isUnmounted) return
    ElMessage.success(isAdding ? '已添加' : '已移除')
    for (const item of results.value) {
      if (item.modID === modID) item.isAdded = isAdding
    }
    await loadAdded()
  } catch {
    // 列表刷新失败时保留已确认的模组状态。
  } finally {
    busyIDs.value = busyIDs.value.filter((id) => id !== modID)
  }
}
</script>

<style scoped>
.tip {
  margin-bottom: 16px;
}

.search {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.keyword {
  max-width: 320px;
}

.sort {
  width: 140px;
}

.pane {
  min-height: 120px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.more {
  margin-top: 16px;
  text-align: center;
}
</style>
