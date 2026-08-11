export interface SubmitGuard {
  isRunning(): boolean
  run<T>(task: () => Promise<T>): Promise<T | undefined>
}

export function createSubmitGuard(): SubmitGuard {
  let running = false

  return {
    isRunning() {
      return running
    },
    async run<T>(task: () => Promise<T>): Promise<T | undefined> {
      if (running) return undefined
      running = true
      try {
        return await task()
      } finally {
        running = false
      }
    }
  }
}
