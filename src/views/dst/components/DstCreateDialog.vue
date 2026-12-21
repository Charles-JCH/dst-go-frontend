<template>
  <el-dialog v-model="isVisible" title="新建存档" width="760px" :close-on-click-modal="false" @open="handleOpen">
    <el-steps :active="step" finish-status="success" simple class="steps">
      <el-step title="初始化存档" />
      <el-step title="存档信息" />
    </el-steps>

    <template v-if="step === 0">
      <el-form ref="initFormRef" :model="initForm" :rules="initRules" label-width="100px" :disabled="isInitLocked">
        <el-form-item label="服务器" prop="serverID">
          <ServerSelect
            v-model="initForm.serverID"
            require-dst
            placeholder="请选择服务器"
            @change="handleServerChange"
          />
        </el-form-item>
        <el-form-item label="槽位" prop="slot">
          <el-select v-model="initForm.slot" :disabled="!initForm.serverID" placeholder="请选择槽位">
            <el-option
              v-for="slot in DST_SLOT_COUNT"
              :key="slot"
              :label="`槽位 ${slot}`"
              :value="slot"
              :disabled="usedSlots.includes(slot)"
            >
              槽位 {{ slot }}{{ usedSlots.includes(slot) ? '（已占用）' : '' }}
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="科雷令牌" prop="clusterToken">
          <el-input
            v-model="initForm.clusterToken"
            type="password"
            show-password
            placeholder="在科雷账号页面生成的服务器令牌"
          />
        </el-form-item>
      </el-form>
      <el-alert
        v-if="initTask?.status === 'failed'"
        type="error"
        :title="`初始化失败：${initTask.errorMessage}`"
        :closable="false"
        class="alert"
      />
      <el-alert
        v-else-if="initTask?.status === 'succeeded'"
        type="success"
        title="初始化完成，请点击下一步填写存档信息"
        :closable="false"
        class="alert"
      />
      <el-alert
        v-else-if="!initTask"
        type="info"
        title="初始化会清空服务器上该槽位的存档目录，再拉取默认存档。"
        :closable="false"
        class="alert"
      />
      <TaskTerminal v-if="initTask" :taskID="initTask.id" height="280px" />
    </template>

    <template v-else>
      <el-form ref="infoFormRef" :model="infoForm" :rules="infoRules" label-width="100px" :disabled="isCreating">
        <DstInfoFields v-if="initForm.serverID" v-model="infoForm" :serverID="initForm.serverID" />
        <el-form-item label="房间密码" prop="password">
          <el-input v-model="infoForm.password" type="password" show-password placeholder="不填写表示不设密码" />
        </el-form-item>
      </el-form>
      <el-alert
        v-if="createTask?.status === 'failed'"
        type="error"
        :title="`创建失败：${createTask.errorMessage}`"
        :closable="false"
        class="alert"
      />
      <TaskTerminal v-if="createTask" :taskID="createTask.id" height="140px" />
    </template>

    <template #footer>
      <el-button @click="isVisible = false">{{ isInitActive || isCreating ? '关闭' : '取消' }}</el-button>
      <template v-if="step === 0">
        <el-button v-if="initTask?.status === 'succeeded'" type="primary" @click="step = 1">下一步</el-button>
        <el-button v-else type="primary" :loading="isSubmitting || isInitActive" @click="handleInit">
          {{ initTask ? '重新初始化' : '初始化' }}
        </el-button>
      </template>
      <el-button v-else type="primary" :loading="isSubmitting || isCreating" @click="handleCreate">
        {{ createTask?.status === 'failed' ? '重试' : '确定' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { createDst, getDstList, initDst } from '@/api/dst'
import ServerSelect from '@/components/ServerSelect.vue'
import { isTaskActive } from '@/api/task'
import TaskTerminal from '@/components/TaskTerminal.vue'
import { useTrackedTask } from '@/composables/useTrackedTask'
import {
  clusterTokenRules,
  DST_SLOT_COUNT,
  dstDescriptionRules,
  dstNameRules,
  dstPasswordRules,
  modsRules
} from '@/utils/validate'
import type { FormInstance, FormRules } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'
import DstInfoFields from './DstInfoFields.vue'

const emit = defineEmits<{ success: [] }>()
const isVisible = defineModel<boolean>({ required: true })

const step = ref(0)
const isSubmitting = ref(false)
const initFormRef = ref<FormInstance>()
const infoFormRef = ref<FormInstance>()

const initForm = reactive({
  serverID: undefined as number | undefined,
  slot: undefined as number | undefined,
  clusterToken: ''
})
const infoForm = ref({ name: '', description: '', maxPlayers: 6, mods: [] as string[], password: '' })
const { task: initTask, track: trackInit } = useTrackedTask()
const { task: createTask, track: trackCreate } = useTrackedTask()
const usedSlots = ref<number[]>([])

const isInitActive = computed(() => !!initTask.value && isTaskActive(initTask.value))
const isCreating = computed(() => !!createTask.value && isTaskActive(createTask.value))
/** 初始化后锁定服务器、槽位和令牌，失败时允许重选。 */
const isInitLocked = computed(() => !!initTask.value && initTask.value.status !== 'failed')

const initRules: FormRules = {
  serverID: [{ required: true, message: '请选择服务器', trigger: 'change' }],
  slot: [{ required: true, message: '请选择槽位', trigger: 'change' }],
  clusterToken: clusterTokenRules(true)
}
const infoRules: FormRules = {
  name: dstNameRules,
  description: dstDescriptionRules,
  maxPlayers: [{ required: true, message: '请输入最大人数', trigger: 'blur' }],
  mods: modsRules,
  password: dstPasswordRules(false)
}

function handleOpen() {
  step.value = 0
  Object.assign(initForm, { serverID: undefined, slot: undefined, clusterToken: '' })
  infoForm.value = { name: '', description: '', maxPlayers: 6, mods: [], password: '' }
  initTask.value = undefined
  createTask.value = undefined
  usedSlots.value = []
}

async function handleServerChange(serverID: number) {
  initForm.slot = undefined
  usedSlots.value = []
  try {
    const res = await getDstList({ serverID, page: 1, pageSize: DST_SLOT_COUNT })
    if (initForm.serverID === serverID) usedSlots.value = res.list.map((d) => d.slot)
  } catch {
    // 提交时由后端再次确认槽位可用性。
  }
}

async function handleInit() {
  const isValid = await initFormRef.value?.validate().catch(() => false)
  if (!isValid) return

  isSubmitting.value = true
  try {
    const task = await initDst({
      serverID: initForm.serverID!,
      slot: initForm.slot!,
      clusterToken: initForm.clusterToken.trim()
    })
    trackInit(task)
  } catch {
    // 初始化请求失败时允许重新选择槽位。
  } finally {
    isSubmitting.value = false
  }
}

async function handleCreate() {
  const isValid = await infoFormRef.value?.validate().catch(() => false)
  if (!isValid || !initTask.value) return

  isSubmitting.value = true
  try {
    const task = await createDst({ ...infoForm.value, initTaskID: initTask.value.id })
    trackCreate(task)
  } catch {
    // 保留初始化任务，允许重试创建。
  } finally {
    isSubmitting.value = false
  }
}

watch(
  () => createTask.value?.status,
  (status) => {
    if (status === 'succeeded') {
      ElMessage.success('存档创建成功')
      isVisible.value = false
      emit('success')
    }
  }
)
</script>

<style scoped>
.steps {
  margin-bottom: 20px;
}

.alert {
  margin-bottom: 12px;
}
</style>
