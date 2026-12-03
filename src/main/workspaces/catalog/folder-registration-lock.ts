let pending: Promise<void> = Promise.resolve()

/** Serialize folder admissions so different spellings of the same real path cannot race. */
export function serializeFolderRegistration<T>(operation: () => Promise<T>): Promise<T> {
  const result = pending.then(operation, operation)
  pending = result.then(
    () => undefined,
    () => undefined
  )
  return result
}

/** Acquire the same admission lane when a caller needs to keep its existing body. */
export async function acquireFolderRegistration(): Promise<() => void> {
  const previous = pending
  let release = (): void => {}
  pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await previous
  return release
}
