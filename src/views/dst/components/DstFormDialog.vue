<template>
  <el-dialog v-model="isVisible" title="编辑存档" width="560px" destroy-on-close>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" :disabled="isSaving">
      <!-- 服务器和槽位决定存档目录与端口，创建后不可更改。 -->
      <el-form-item label="服务器">
        <el-input :model-value="dst.serverName" disabled />
      </el-form-item>
      <el-form-item label="槽位">
        <el-input :model-value="`槽位 ${dst.slot}`" disabled />
      </el-form-item>
      <DstInfoFields v-model="form" :serverID="dst.serverID" />
      <el-form-item label="房间密码" prop="password">
        <div class="password">
          <el-switch v-model="isPasswordEnabled" />
          <el-input
            v-if="isPasswordEnabled"
            v-model="form.password"
            type="password"
            show-password
            :placeholder="isKeepPassword ? '已设置，不填写则不修改' : '玩家加入时需要输入'"
          />
        </div>
      </el-form-item>
      <el-form-item label="科雷令牌" prop="clusterToken">
        <el-input v-model="form.clusterToken" type="password" show-password placeholder="已设置，不填写则不修改" />
      </el-form-item>
    </el-form>
    <el-alert
      v-if="task?.status === 'failed'"
      type="error"
      :title="`保存失败：${task.errorMessage}`"
      :closable="false"
      class="alert"
    />
    <el-alert
      v-else
      type="info"
      title="保存时会把配置写入服务器，存档运行中时需重启后生效。"
      :closable="false"
      class="alert"
    />
    <TaskTerminal v-if="task" :taskID="task.id" height="140px" />
    <template #footer>
      <el-button @click="isVisible = false">{{ isSaving ? '关闭' : '取消' }}</el-button>
      <el-button type="primary" :loading="isLoading || isSaving" @click="handleSubmit">
        {{ task?.status === 'failed' ? '重试' : '确定' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { updateDst, type DstListItem, type UpdateDstParams } from '@/api/dst'
import { isTaskActive } from '@/api/task'
import TaskTerminal from '@/components/TaskTerminal.vue'
import { useTrackedTask } from '@/composables/useTrackedTask'
import { clusterTokenRules, dstDescriptionRules, dstNameRules, dstPasswordRules, modsRules } from '@/utils/validate'
import type { FormInstance, FormRules } from 'element-plus'
import { computed, ref, watch } from 'vue'
import DstInfoFields from './DstInfoFields.vue'

const props = defineProps<{ dst: DstListItem }>()
const emit = defineEmits<{ success: [] }>()
const isVisible = defineModel<boolean>({ required: true })

const formRef = ref<FormInstance>()
const isLoading = ref(false)
const { task, track } = useTrackedTask()
const isSaving = computed(() => !!task.value && isTaskActive(task.value))
const form = ref({ name: '', description: '', maxPlayers: 6, mods: [] as string[], password: '', clusterToken: '' })

// 已有密码时，留空保留原值，关闭开关则清除密码。
const isPasswordEnabled = ref(false)
const isKeepPassword = computed(() => props.dst.hasPassword && isPasswordEnabled.value)

const rules = computed<FormRules>(() => ({
  name: dstNameRules,
  description: dstDescriptionRules,
  maxPlayers: [{ required: true, message: '请输入最大人数', trigger: 'blur' }],
  mods: modsRules,
  password: isPasswordEnabled.value ? dstPasswordRules(!isKeepPassword.value) : [],
  clusterToken: clusterTokenRules(false)
}))

watch(
  isVisible,
  (visible) => {
    if (!visible) return
    const { name, description, maxPlayers, mods, hasPassword } = props.dst
    form.value = { name, description, maxPlayers, mods: [...mods], password: '', clusterToken: '' }
    isPasswordEnabled.value = hasPassword
    task.value = undefined
  },
  { immediate: true }
)

async function handleSubmit() {
  const isValid = await formRef.value?.validate().catch(() => false)
  if (!isValid) return

  const { name, description, maxPlayers, mods } = form.value
  const password = isPasswordEnabled.value ? form.value.password : ''
  const clusterToken = form.value.clusterToken.trim()
  const data: UpdateDstParams = { name, maxPlayers }
  const original = props.dst
  if (description !== original.description) data.description = description
  if (mods.length !== original.mods.length || mods.some((id, i) => id !== original.mods[i])) data.mods = mods
  if (password || (original.hasPassword && !isPasswordEnabled.value)) data.password = password
  if (clusterToken) data.clusterToken = clusterToken

  isLoading.value = true
  try {
    const created = await updateDst(props.dst.id, data)
    track(created)
  } catch {
    // 保留未提交的配置，避免重新填写。
  } finally {
    isLoading.value = false
  }
}

watch(
  () => task.value?.status,
  (status) => {
    if (status === 'succeeded') {
      ElMessage.success('保存成功')
      isVisible.value = false
      emit('success')
    }
  }
)
</script>

<style scoped>
.alert {
  margin-bottom: 12px;
}

.password {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
}
</style>
