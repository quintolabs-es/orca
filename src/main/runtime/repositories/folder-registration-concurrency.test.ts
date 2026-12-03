import { mkdtemp, mkdir, realpath, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { expect, it } from 'vitest'
import { addLocalRepoFromPath } from '../../ipc/repos/local-repo-registration'
import { Store } from '../../persistence/loading-store/store'
import { closeTestStores, createSqliteTestStore } from '../../persistence/persistence-test-harness'
import { OrcaRuntimeService } from '../orca-runtime'

it('registers a folder only once when an alias is added concurrently', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'orca-folder-registration-')))
  try {
    const folder = join(root, 'workspace')
    const alias = join(root, 'alias')
    await mkdir(folder)
    await promisify(execFile)('git', ['init', root])
    await symlink(folder, alias, process.platform === 'win32' ? 'junction' : 'dir')
    const store = createSqliteTestStore(Store, { dataFile: join(root, 'profile', 'data.json') })
    const service = new OrcaRuntimeService(store)
    const [desktop, runtime] = await Promise.all([
      addLocalRepoFromPath(store, folder, 'folder'),
      service.addRepo(alias, 'folder')
    ])
    if ('error' in desktop) {
      throw new Error(desktop.error)
    }
    expect(desktop.repo.id).toBe(runtime.id)
    expect(store.getRepos()).toHaveLength(1)
    expect(store.getRepos()[0].kind).toBe('folder')
  } finally {
    await closeTestStores()
    await rm(root, { recursive: true, force: true, maxRetries: 3 })
  }
})
