export function revealWheel(stage, { visualViewport, innerHeight }) {
  const { top, bottom } = stage.getBoundingClientRect()
  const viewportTop = visualViewport?.offsetTop ?? 0
  const viewportBottom = viewportTop + (visualViewport?.height ?? innerHeight)
  if (top < viewportTop || bottom > viewportBottom) {
    stage.scrollIntoView({ behavior: 'instant', block: 'start' })
  }
}
