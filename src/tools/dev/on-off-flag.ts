export function onOffFlag(enabled: boolean): { on: true } | { off: true } {
  return enabled ? { on: true } : { off: true }
}
