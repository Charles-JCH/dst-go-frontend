<template>
  <div>
    <div>{{ text }}</div>
    <el-progress
      v-if="percent !== null"
      :percentage="Math.round(percent)"
      :status="status"
      :stroke-width="4"
      :show-text="false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text: string; percent: number | null }>()

const status = computed(() => {
  if (props.percent === null) return undefined
  if (props.percent > 90) return 'exception'
  if (props.percent > 80) return 'warning'
  return undefined
})
</script>
