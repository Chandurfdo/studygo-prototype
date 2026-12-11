import { RefObject, useEffect, useRef } from 'react'

// The popup that is open right now (anywhere in the app). Opening another one closes it,
// so only one popup, dropdown or popover is ever open at a time.
let openPopup: { close: () => void } | null = null

type Refs = RefObject<HTMLElement | null> | RefObject<HTMLElement | null>[]

/**
 * Closes a popup on a click outside it or on Escape.
 * `refs`: the popup and its toggle button (clicks inside them never close it, so the
 * button can toggle the popup itself). `open`: whether the popup is showing.
 * Options: `ignore` marks other targets as "inside"; `onEscape` replaces onClose for Escape.
 */
export function useClickOutside(
  refs: Refs,
  open: boolean,
  onClose: () => void,
  options: { ignore?: (target: Element) => boolean; onEscape?: () => void } = {},
) {
  const latest = useRef({ refs, onClose, options })
  latest.current = { refs, onClose, options }
  useEffect(() => {
    if (!open) return
    const me = { close: () => latest.current.onClose() }
    if (openPopup && openPopup !== me) openPopup.close()
    openPopup = me
    const inside = (target: Node) => {
      const { refs, options } = latest.current
      const list = Array.isArray(refs) ? refs : [refs]
      if (list.some((r) => r.current?.contains(target))) return true
      return target instanceof Element && !!options.ignore?.(target)
    }
    const down = (e: PointerEvent) => {
      if (!inside(e.target as Node)) latest.current.onClose()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const { onEscape } = latest.current.options
      if (onEscape) onEscape()
      else latest.current.onClose()
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('keydown', key)
      if (openPopup === me) openPopup = null
    }
  }, [open])
}
