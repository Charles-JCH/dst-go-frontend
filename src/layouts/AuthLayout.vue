<template>
  <div class="auth">
    <div class="theme"><ThemeSwitch /></div>
    <el-card class="card">
      <template #header>{{ route.meta.title }}</template>
      <router-view />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import ThemeSwitch from '@/components/ThemeSwitch.vue'
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<style scoped>
.auth {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: url('@/assets/images/backgrounds/background_light.webp') center / cover no-repeat;
}

html.dark .auth {
  background-image: url('@/assets/images/backgrounds/background_dark.webp');
}

.theme {
  position: absolute;
  top: 20px;
  right: 24px;
}

/* 九宫格按原图像素切分，固定四角，边框宽度按显示比例缩放。 */
.auth .card {
  --el-card-bg-color: transparent;
  --el-card-border-color: rgb(90 67 48 / 30%);
  --el-card-padding: 12px;
  --el-text-color-primary: #3d2b1f;
  --el-text-color-regular: #5a4330;
  --el-text-color-placeholder: #9a8063;
  --el-fill-color-blank: rgb(255 250 240 / 70%);
  --el-border-color: #b89b74;
  --el-border-color-hover: #8a6d4a;
  --el-box-shadow-light: none;

  width: 460px;
  max-width: calc(100vw - 32px);
  border-color: transparent;
  border-style: solid;
  border-width: 65px 52px 56px;
  border-image: url('@/assets/images/decorations/form.webp') 80 64 70 fill / 65px 52px 56px stretch;
  border-radius: 0;
  box-shadow: none;
}

.card :deep(.el-card__header) {
  padding-top: 0;
  font-size: 18px;
  font-weight: 600;
  text-align: center;
}

.card :deep(a) {
  color: #7a4a1e;
}

/* 按钮两端固定，仅拉伸中间纹理。 */
.card :deep(.submit) {
  --el-button-text-color: #fff3dc;
  --el-button-hover-text-color: #fff3dc;
  --el-button-active-text-color: #fff3dc;
  --el-button-bg-color: transparent;
  --el-button-hover-bg-color: transparent;
  --el-button-active-bg-color: transparent;
  --el-button-border-color: transparent;
  --el-button-hover-border-color: transparent;
  --el-button-active-border-color: transparent;

  height: 44px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 2px;
  text-shadow: 0 1px 2px rgb(0 0 0 / 70%);
  border-style: solid;
  border-width: 0 19px;
  border-image: url('@/assets/images/decorations/button.webp') 0 28 fill / 0 19px stretch;
  border-radius: 0;
  transition: filter 0.2s;
}

.card :deep(.submit:hover) {
  filter: brightness(1.12);
}

.card :deep(.submit:active),
.card :deep(.submit.is-loading) {
  filter: brightness(0.9);
}

/* 避免加载遮罩只覆盖按钮中段。 */
.card :deep(.submit.is-loading::before) {
  display: none;
}
</style>
