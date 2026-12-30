<script setup lang="ts">
import { ref } from 'vue'
import ToolIcon from './ToolIcon.vue'

const props = defineProps<{
  icon: 'scan' | 'pages' | 'print'
  label: string
  disabled: boolean
  compact?: boolean
}>()
const emit = defineEmits<{ select: [files: File[]] }>()
const picker = ref<HTMLInputElement>()
const camera = ref<HTMLInputElement>()
const dragging = ref(false)

function select(files?: FileList | null) {
  dragging.value = false
  if (files?.length && !props.disabled) emit('select', Array.from(files))
}

function change(event: Event) {
  const input = event.target as HTMLInputElement
  select(input.files)
  input.value = ''
}
</script>

<template>
  <div
    class="picker"
    :class="{ compact, over: dragging }"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="select($event.dataTransfer?.files)"
  >
    <input
      ref="picker"
      hidden
      type="file"
      :multiple="icon === 'pages'"
      :accept="icon === 'pages' ? 'application/pdf,.pdf' : 'image/jpeg,image/png,.jpg,.jpeg,.png'"
      :disabled="disabled"
      @change="change"
    />
    <ToolIcon v-if="!compact" :name="icon" />
    <div class="row">
      <button type="button" class="choose" :disabled="disabled" @click="picker?.click()">
        + {{ label }}
      </button>
      <template v-if="icon === 'scan'">
        <input
          ref="camera"
          hidden
          type="file"
          accept="image/*"
          capture="environment"
          @change="change"
        />
        <button type="button" class="choose camera" :disabled="disabled" @click="camera?.click()">
          Kamera
        </button>
      </template>
    </div>
    <template v-if="!compact">
      <span>{{
        icon === 'pages' ? 'Satu atau beberapa PDF · Total maks. 50 MB' : 'Satu gambar JPG atau PNG'
      }}</span>
      <small class="drag-hint">Atau tarik file ke sini</small>
    </template>
  </div>
</template>

<style scoped src="../views/tool.css"></style>
<style scoped>
.picker {
  text-align: center;
  background: color-mix(in srgb, var(--tool-color) 20%, white);
}

.over {
  background: var(--tool-color);
}

.row {
  justify-content: center;
}

.camera {
  background: white;
}
</style>
