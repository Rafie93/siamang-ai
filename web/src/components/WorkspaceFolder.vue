<script setup>
import { Copy, FolderOpen } from '@lucide/vue'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useOfficeStore } from '@/stores/office'

// Where a project's code is on this computer: its workspace and, while one exists, the task's own folder.
const props = defineProps({
  workspace: { type: Object, default: null },
  projectId: { type: String, required: true },
  taskId: { type: String, default: '' },
  showTask: { type: Boolean, default: true },
})
const office = useOfficeStore()
const copied = ref('')
const rows = computed(() => {
  const w = props.workspace
  if (!w?.folder) return []
  const out = [
    {
      which: 'project',
      label: 'Folder proyek',
      path: w.folder,
      note:
        w.kind === 'local'
          ? `Source code proyek. Yang disetujui di-merge ke ${w.default_branch || 'main'} di sini.`
          : 'Clone repo GitHub. Yang disetujui di-commit ke branch task, lalu PR di GitHub.',
    },
  ]
  if (props.showTask && props.taskId && w.task_folder)
    out.push({
      which: 'task',
      label: 'Folder kerja task',
      path: w.task_folder,
      note: 'File dari Programmer selagi bekerja, belum di-commit. Dihapus setelah masuk ke Git.',
    })
  return out
})
async function copy(path) {
  try {
    await navigator.clipboard.writeText(path)
    copied.value = path
    setTimeout(() => (copied.value = copied.value === path ? '' : copied.value), 2000)
  } catch {
    copied.value = ''
  }
}
</script>

<template>
  <ul v-if="rows.length" class="plain-list workspace-folders" aria-label="Lokasi source code">
    <li v-for="r in rows" :key="r.which">
      <div class="workspace-folder-text">
        <strong>{{ r.label }}</strong>
        <code class="block">{{ r.path }}</code>
        <small class="block muted">{{ r.note }}</small>
      </div>
      <div class="row">
        <AppButton
          variant="secondary"
          size="sm"
          :disabled="office.busy"
          @click="office.openFolder(projectId, r.which, taskId)"
        >
          <FolderOpen :size="15" aria-hidden="true" /> Buka folder
        </AppButton>
        <AppButton variant="ghost" size="sm" @click="copy(r.path)">
          <Copy :size="15" aria-hidden="true" /> {{ copied === r.path ? 'Tersalin' : 'Salin path' }}
        </AppButton>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.workspace-folders li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding: 8px 0;
}
.workspace-folder-text {
  min-width: 0;
}
.workspace-folder-text code {
  overflow-wrap: anywhere;
}
</style>
