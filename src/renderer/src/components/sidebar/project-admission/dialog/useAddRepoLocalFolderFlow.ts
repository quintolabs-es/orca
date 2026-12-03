import { useCallback, useRef } from 'react'
import { toast } from 'sonner'
import type { AddRepoExistingWorkspaceSource } from '../../../../../../shared/telemetry/schemas/telemetry-property-schemas'
import type { WorktreeFetchOptions } from '@/store/slices/worktrees/listing/worktree-fetch-options'
import type { RepoSlice } from '@/store/repos/repo-state'
import type { AppState } from '@/store/types'
import type { ShowNestedRepoReviewArgs } from '../nested-import/useAddRepoNestedReviewState'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import { addRepoBusyLabels } from './add-repo-busy-labels'
import {
  addLocalPathsForGeneration,
  heldByWslHostOffer,
  useDroppedLocalPathAutoAdd,
  usePickedLocalPathsAutoAdd,
  type LocalPathAddMode,
  type LocalPathAddResult,
  type OfferWslHost
} from './add-repo-local-path-batch'
import { runWithFinally } from '@/lib/run-with-finally'

export function useAddRepoLocalFolderFlow({
  isOpen,
  droppedLocalPath,
  pickedLocalPaths = null,
  onPickedPathsUnsettled,
  activeRuntimeEnvironmentId,
  closeModal,
  setActiveNestedScanId,
  setNestedScanInProgress,
  onGitRepoReady,
  setIsAdding,
  setAddProjectBusyLabel,
  offerWslHost
}: {
  isOpen: boolean
  droppedLocalPath: string
  pickedLocalPaths?: readonly string[] | null
  /** Close a suppressed start dialog when pre-picked paths finish without opening nested review or another modal. */
  onPickedPathsUnsettled?: () => void
  activeRuntimeEnvironmentId: string | null | undefined
  addRepoPath: RepoSlice['addRepoPath']
  openModal: AppState['openModal']
  closeModal: () => void
  fetchWorktrees: (repoId: string, options?: WorktreeFetchOptions) => Promise<unknown>
  scanNestedRepos: RepoSlice['scanNestedRepos']
  setActiveNestedScanId: (scanId: string | null, runtimeEnvironmentId?: string | null) => void
  setNestedScanInProgress: (inProgress: boolean) => void
  showNestedRepoReview: (args: ShowNestedRepoReviewArgs) => void
  onGitRepoReady: (
    repoId: string,
    source: AddRepoExistingWorkspaceSource,
    executionHostId?: ExecutionHostId
  ) => Promise<void>
  setIsAdding: (isAdding: boolean) => void
  setAddProjectBusyLabel: (label: string | null) => void
  /** True when it held this single local path to offer running its WSL distro as a host. */
  offerWslHost?: OfferWslHost
}): {
  handleBrowse: () => Promise<void>
  resetLocalFolderFlow: () => void
  handleAddLocalPath: (path: string, source: AddRepoExistingWorkspaceSource) => Promise<unknown>
} {
  const localAddGenRef = useRef(0)
  const droppedLocalPathHandledRef = useRef<string | null>(null)
  const pickedLocalPathsHandledRef = useRef<readonly string[] | null>(null)

  const resetLocalFolderFlow = useCallback((): void => {
    localAddGenRef.current++
    droppedLocalPathHandledRef.current = null
    pickedLocalPathsHandledRef.current = null
  }, [])

  const clearNestedScanState = useCallback((): void => {
    setNestedScanInProgress(false)
    setActiveNestedScanId(null)
  }, [setActiveNestedScanId, setNestedScanInProgress])

  const finishAddAttempt = useCallback(
    (gen?: number): void => {
      if (gen === undefined || gen === localAddGenRef.current) {
        clearNestedScanState()
        setIsAdding(false)
        setAddProjectBusyLabel(null)
      }
    },
    [clearNestedScanState, setAddProjectBusyLabel, setIsAdding]
  )

  const addLocalPathForGeneration = useCallback(
    async (
      path: string,
      _source: AddRepoExistingWorkspaceSource,
      gen: number,
      mode: LocalPathAddMode = 'single'
    ): Promise<LocalPathAddResult> => {
      if (activeRuntimeEnvironmentId?.trim()) {
        toast.error(
          translate(
            'auto.components.sidebar.useAddRepoLocalFolderFlow.7ab10e4974',
            'Use a host path to add projects from a remote host.'
          )
        )
        closeModal()
        return { status: 'paused' }
      }
      setAddProjectBusyLabel(addRepoBusyLabels.openingFolder())
      const repo = await useAppStore.getState().addNonGitFolder(path, {
        runtimeEnvironmentId: activeRuntimeEnvironmentId ?? null
      })
      if (gen !== localAddGenRef.current) {
        return { status: 'cancelled' }
      }
      if (!repo) {
        return { status: 'failed' }
      }
      if (mode === 'single') {
        closeModal()
      }
      return { status: 'completed', repo }
    },
    [activeRuntimeEnvironmentId, closeModal, setAddProjectBusyLabel]
  )

  const handleAddLocalPath = useCallback(
    async (
      path: string,
      source: AddRepoExistingWorkspaceSource,
      mode: LocalPathAddMode = 'single'
    ): Promise<LocalPathAddResult> => {
      const gen = ++localAddGenRef.current
      setIsAdding(true)
      return runWithFinally(
        () => addLocalPathForGeneration(path, source, gen, mode),
        () => finishAddAttempt(gen)
      )
    },
    [addLocalPathForGeneration, finishAddAttempt, setIsAdding]
  )

  const handleAddLocalPaths = useCallback(
    async (paths: readonly string[], source: AddRepoExistingWorkspaceSource, gen: number) => {
      const outcome = await addLocalPathsForGeneration({
        paths,
        source,
        gen,
        isCurrentGen: () => gen === localAddGenRef.current,
        activeRuntimeEnvironmentId,
        addLocalPathForGeneration,
        onGitRepoReady
      })
      if (paths.length > 1 && outcome === 'completed') {
        closeModal()
      }
      return outcome
    },
    [activeRuntimeEnvironmentId, addLocalPathForGeneration, closeModal, onGitRepoReady]
  )

  useDroppedLocalPathAutoAdd({
    isOpen,
    droppedLocalPath,
    droppedLocalPathHandledRef,
    localAddGenRef,
    offerWslHost,
    addPath: handleAddLocalPath
  })

  usePickedLocalPathsAutoAdd({
    isOpen,
    pickedLocalPaths,
    pickedLocalPathsHandledRef,
    localAddGenRef,
    offerWslHost,
    addPaths: handleAddLocalPaths,
    onUnsettled: onPickedPathsUnsettled,
    setIsAdding,
    onFinishAttempt: finishAddAttempt
  })

  const handleBrowse = useCallback(async (): Promise<void> => {
    const gen = ++localAddGenRef.current
    setIsAdding(true)
    setAddProjectBusyLabel(addRepoBusyLabels.chooseFolder())
    await runWithFinally(
      async () => {
        const paths = await window.api.repos.pickFolders()
        if (paths.length === 0 || gen !== localAddGenRef.current) {
          return
        }
        const isCurrent = (): boolean => gen === localAddGenRef.current
        if (
          paths.length === 1
            ? await heldByWslHostOffer(offerWslHost, paths[0], isCurrent)
            : !isCurrent()
        ) {
          return
        }
        await handleAddLocalPaths(paths, 'local_folder_picker', gen)
      },
      () => finishAddAttempt(gen)
    )
  }, [finishAddAttempt, handleAddLocalPaths, offerWslHost, setAddProjectBusyLabel, setIsAdding])

  return { handleBrowse, resetLocalFolderFlow, handleAddLocalPath }
}
