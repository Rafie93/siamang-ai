<script setup>
import WorkspaceFolder from '@/components/WorkspaceFolder.vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppTag from '@/components/ui/AppTag.vue'
import { approvalChips } from '@/domain/evidence.js'
import { errorText } from '@/domain/labels.js'
import { useOfficeStore } from '@/stores/office'

const office = useOfficeStore()
// The backend says which decisions a proposal allows; an older backend sends none, so eligibility decides.
const decides = (a, d) =>
  Array.isArray(a.decisions) ? a.decisions.includes(d) : d !== 'accept_risk' || !a.eligible
const approveAction = a =>
  decides(a, 'approve') && a.eligible ? 'approve' : decides(a, 'accept_risk') ? 'accept_risk' : null
</script>

<template>
  <AppCard title="Persetujuan proposal">
    <p>
      Periksa patch, QA, dan review sebelum memutuskan. Untuk proyek GitHub, persetujuan membuat commit di
      branch task dan membuka PR. Merge tetap Anda yang melakukan.
    </p>
    <p v-if="!office.approvals.length" class="muted">Tidak ada proposal menunggu keputusan.</p>
    <div class="stack">
      <AppCard
        v-for="a in office.approvals"
        :key="a.run_id"
        inset
        :title="a.task_id"
        :subtitle="`${a.wait_reason} · ${a.error ? 'Bukti tidak bisa dibaca' : a.eligible ? 'Lolos QA dan Review' : 'Belum lolos pemeriksaan: bisa diterima dengan risiko'}`"
      >
        <AppAlert v-if="a.error" tone="error" class="mb">{{ errorText(a.error) }}</AppAlert>
        <div class="row mb">
          <AppTag v-for="chip in approvalChips(a)" :key="chip.key" :tone="chip.tone" class="approval-chip">
            {{ chip.text }}
          </AppTag>
        </div>
        <WorkspaceFolder
          class="mb"
          :workspace="a.workspace"
          :project-id="office.projectId"
          :task-id="a.task_id"
        />
        <div class="row">
          <AppButton variant="secondary" @click="office.readEvidence(a)">Baca bukti</AppButton>
          <AppButton
            :disabled="!office.can('approve') || !approveAction(a)"
            @click="office.ask(approveAction(a), a.run_id)"
          >
            {{ approveAction(a) === 'accept_risk' ? 'Approve dengan risiko' : 'Approve' }}
          </AppButton>
          <AppButton
            variant="danger"
            :disabled="!office.can('approve') || !decides(a, 'reject')"
            @click="office.ask('reject', a.run_id)"
          >
            Reject
          </AppButton>
        </div>
      </AppCard>
    </div>
    <template v-if="office.rejectedApprovals.length">
      <h3 class="section-title mt">Proposal yang ditolak</h3>
      <p class="muted">
        Kodenya masih tersimpan. Pulihkan untuk memutuskan ulang; penolakan sebelumnya tetap tercatat.
      </p>
      <div class="stack">
        <AppCard
          v-for="r in office.rejectedApprovals"
          :key="r.run_id"
          inset
          :title="r.task_id"
          :subtitle="`Ditolak oleh ${r.approver_id}${r.reason ? ': ' + r.reason : ''}`"
        >
          <div class="row">
            <AppButton :disabled="!office.can('approve')" @click="office.ask('reopen', r.run_id)">
              Pulihkan
            </AppButton>
          </div>
        </AppCard>
      </div>
    </template>
    <small class="faint block mt">Maksimum 100 proposal ditampilkan oleh API.</small>
  </AppCard>
</template>
