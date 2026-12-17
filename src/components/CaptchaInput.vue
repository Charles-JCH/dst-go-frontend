<template>
  <div class="captcha">
    <el-input v-model="code" placeholder="图形验证码" />
    <div class="image" title="点击刷新" @click="handleRefresh">
      <img v-if="image" :src="image" alt="图形验证码" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { getCaptcha } from '@/api/auth'
import { onMounted, ref } from 'vue'

const code = defineModel<string>({ default: '' })
const captchaID = defineModel<string>('captchaID', { default: '' })
const image = ref('')

/** 图形验证码仅可使用一次，提交后需刷新。 */
async function handleRefresh() {
  const res = await getCaptcha().catch(() => null)
  if (!res) return
  captchaID.value = res.captchaID
  image.value = res.captchaImg
  code.value = ''
}

onMounted(handleRefresh)
defineExpose({ refresh: handleRefresh })
</script>

<style scoped>
.captcha {
  display: flex;
  gap: 8px;
  width: 100%;
}

.image {
  flex-shrink: 0;
  width: 110px;
  height: 32px;
  overflow: hidden;
  cursor: pointer;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
}

img {
  width: 100%;
  height: 100%;
}
</style>
