import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

/*
  A fixed-size product mockup (the hero shelf, the reading dashboard) that
  shrinks to the width of its column instead of reflowing, so the little
  cards inside keep their designed proportions on phones. The wrapper takes
  the scaled height, so nothing overlaps the section below.
*/
export function Scaled({
  width,
  height,
  children,
  className,
}: {
  width: number
  height: number
  children: ReactNode
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setScale(Math.min(1, el.clientWidth / width))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])

  return (
    <div ref={box} className={cx('relative w-full', className)} style={{ height: Math.round(height * scale) }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width, height, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  )
}
