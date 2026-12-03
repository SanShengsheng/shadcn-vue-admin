const fallbackDuration = 240

export function createPaletteTransition(root = document.documentElement) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let active: ViewTransition | undefined
  let timer: number | undefined
  let revision = 0

  function cancel() {
    revision += 1
    active?.skipTransition()
    active = undefined
    window.clearTimeout(timer)
    delete root.dataset.paletteTransition
  }

  function run(apply: () => void, animate: boolean) {
    cancel()
    if (!animate || reducedMotion.matches || document.hidden) {
      apply()
      return
    }

    if (typeof document.startViewTransition !== 'function') {
      root.dataset.paletteTransition = 'colors'
      apply()
      timer = window.setTimeout(() => { delete root.dataset.paletteTransition }, fallbackDuration + 40)
      return
    }

    const request = revision
    root.dataset.paletteTransition = 'snapshot'
    active = document.startViewTransition(() => {
      if (request === revision) apply()
    })
    const finish = () => {
      if (request === revision) {
        active = undefined
        delete root.dataset.paletteTransition
      }
    }
    void active.ready.catch(() => {})
    void active.finished.then(finish, finish)
  }

  return { run, cancel }
}
