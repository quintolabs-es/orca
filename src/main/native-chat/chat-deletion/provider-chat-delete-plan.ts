import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { AiVaultDeleteSessionArgs } from '../../../shared/ai-vault/contracts/ai-vault-session-deletion'

function planPath(chatId: string): string {
  const dataPath = process.env.ORCA_USER_DATA_PATH
  if (!dataPath) {
    throw new Error('Chat deletion requires an application data directory')
  }
  const id = createHash('sha256').update(chatId).digest('hex')
  return join(dataPath, 'pending-provider-chat-deletions', `${id}.json`)
}

export async function readProviderChatDeletePlan(chatId: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(planPath(chatId), 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null
    }
    throw error
  }
}

export async function writeProviderChatDeletePlan(
  chatId: string,
  targets: readonly AiVaultDeleteSessionArgs[]
): Promise<void> {
  const destination = planPath(chatId)
  const directory = dirname(destination)
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const temporary = `${destination}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, JSON.stringify(targets), { mode: 0o600, flag: 'wx' })
    await rename(temporary, destination)
  } finally {
    await rm(temporary, { force: true })
  }
}

export async function clearProviderChatDeletePlan(chatId: string): Promise<void> {
  await rm(planPath(chatId), { force: true })
}
