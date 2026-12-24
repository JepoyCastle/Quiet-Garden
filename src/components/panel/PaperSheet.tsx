import { memo, useMemo } from 'react'
import { roughen, seededRandom, softPath } from './cutPath.ts'
import { useElementSize } from './useElementSize.ts'

/** A sheet of thick cut paper. Fills its positioned parent. */
export const PaperSheet = memo(function PaperSheet({ seed }: { seed: string }) {
  const { ref, width, height } = useElementSize()
  const outline = useMemo(() => {
    const corners = [
      { x: 1, y: 2 },
      { x: width - 2, y: 0 },
      { x: width, y: height - 3 },
      { x: 3, y: height },
    ]
    return softPath(roughen(corners, seededRandom(seed), { stray: 1.6, corner: 7 }))
  }, [width, height, seed])

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden="true">
      <svg
        width={width}
        height={height}
        className="overflow-visible"
        style={{ filter: 'drop-shadow(3px 10px 9px rgb(36 56 43 / 0.32))' }}
      >
        <path d={outline} fill="#c9b793" transform="translate(1 2.5)" />
        <path d={outline} fill="#f1e7d2" />
      </svg>
    </div>
  )
})
