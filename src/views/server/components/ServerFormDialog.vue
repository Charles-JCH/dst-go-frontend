<template>
  <el-dialog
    v-model="isVisible"
    :title="isEdit ? '编辑服务器' : '新增服务器'"
    width="480px"
    destroy-on-close
    @open="handleOpen"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" @keyup.enter="handleSubmit">
      <el-form-item label="名称" prop="name">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="IP" prop="ip">
        <el-input v-model="form.ip" :disabled="isEdit" placeholder="请输入公网 IPv4 或 IPv6 地址" />
      </el-form-item>
      <el-form-item label="SSH 端口" prop="port">
        <el-input-number v-model="form.port" :min="1" :max="65535" :disabled="isEdit" controls-position="right" />
      </el-form-item>
      <el-form-item label="SSH 用户名" prop="username">
        <el-input v-model="form.username" :disabled="isEdit" placeholder="root 或已配置 sudo 免密的用户" />
      </el-form-item>
      <el-form-item label="SSH 密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          :placeholder="isEdit ? '不填写则不修改密码' : ''"
        />
      </el-form-item>
      <el-alert
        v-if="isEdit"
        type="info"
        :closable="false"
        title="IP、端口、用户名不可修改。重新填写密码时会验证 SSH 登录并重新绑定主机公钥，请先确认服务器可信。"
      />
    </el-form>
    <template #footer>
      <el-button @click="isVisible = false">取消</el-button>
      <el-button type="primary" :loading="isLoading" @click="handleSubmit">
        {{ isLoading && form.password ? '正在验证 SSH' : '确定' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { createServer, updateServer, type Server } from '@/api/server'
import { ipRules, linuxUserRules } from '@/utils/validate'
import type { FormInstance, FormRules } from 'element-plus'
import { computed, reactive, ref } from 'vue'

const props = defineProps<{ server?: Server }>()
const emit = defineEmits<{ success: [] }>()
const isVisible = defineModel<boolean>({ required: true })

const isEdit = computed(() => !!props.server)
const formRef = ref<FormInstance>()
const isLoading = ref(false)

const DEFAULT_FORM = { name: '', ip: '', port: 22, username: '', password: '' }
const form = reactive({ ...DEFAULT_FORM })

const rules = computed<FormRules>(() => ({
  name: [
    { required: true, whitespace: true, message: '请输入服务器名称', trigger: 'blur' },
    { max: 64, message: '名称最长 64 位', trigger: 'blur' }
  ],
  ip: isEdit.value ? [] : ipRules,
  port: isEdit.value ? [] : [{ required: true, message: '请输入 SSH 端口', trigger: 'blur' }],
  // Agent 使用该账号运行，非 root 账号需要免密 sudo。
  username: isEdit.value ? [] : linuxUserRules,
  password: [
    ...(isEdit.value ? [] : [{ required: true, message: '请输入 SSH 密码', trigger: 'blur' }]),
    { max: 256, message: '密码最长 256 位', trigger: 'blur' }
  ]
}))

function handleOpen() {
  const { name, ip, port, username } = props.server ?? DEFAULT_FORM
  Object.assign(form, { name, ip, port, username, password: '' })
}

async function handleSubmit() {
  const isValid = await formRef.value?.validate().catch(() => false)
  if (!isValid || isLoading.value) return

  isLoading.value = true
  try {
    if (props.server) {
      // 省略空密码，保留原凭证。
      const { name, password } = form
      await updateServer(props.server.id, password ? { name, password } : { name })
    } else {
      await createServer(form)
    }
    ElMessage.success(isEdit.value ? '保存成功' : '创建成功')
    isVisible.value = false
    emit('success')
  } catch {
    // 保留表单输入，等待用户修正。
  } finally {
    isLoading.value = false
  }
}
</script>
