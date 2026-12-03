import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'

export function FolderWorkspacePicker(): React.JSX.Element {
  const t = useTranslate()
  const closeModal = useAppStore((state) => state.closeModal)
  const modalKind = useAppStore((state) => state.activeModal)
  const modalData = useAppStore((state) => state.modalData)
  const droppedPath =
    typeof modalData.addOnThisComputerPath === 'string' ? modalData.addOnThisComputerPath : null
  const [busy, setBusy] = useState(false)
  const choose = async (): Promise<void> => {
    setBusy(true)
    try {
      const path = droppedPath ?? (await window.api.repos.pickFolder())
      if (
        path &&
        (await useAppStore.getState().addNonGitFolder(path, { runtimeEnvironmentId: null }))
      ) {
        if (
          useAppStore.getState().activeModal === modalKind &&
          useAppStore.getState().modalData === modalData
        ) {
          closeModal()
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          closeModal()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('auto.components.sidebar.SidebarHeader.92154beb7e', 'New workspace')}
          </DialogTitle>
          <DialogDescription>
            {droppedPath ??
              t('auto.components.sidebar.addRepoBusyLabels.chooseFolder', 'Choose a folder...')}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={closeModal} disabled={busy}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            onClick={() => {
              void choose()
            }}
            disabled={busy}
          >
            {droppedPath
              ? t('auto.components.QuickOpen.61b1c871a6', 'Open')
              : t('auto.components.sidebar.addRepoBusyLabels.chooseFolder', 'Choose a folder...')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
