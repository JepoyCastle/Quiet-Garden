import { useCallback, useEffect, useState } from 'react'
import type { ZoneId } from '../lib/types.ts'
import { FIRST_ZONE, isZoneId } from '../lib/zones.ts'

function zoneInAddress(): ZoneId {
  const name = window.location.hash.slice(1)
  return isZoneId(name) ? name : FIRST_ZONE
}

/**
 * The zone being visited. Kept in the address, so a reload or a shared link opens the same one and
 * the Back button returns to the one before.
 */
export function useZone(): [ZoneId, (zone: ZoneId) => void] {
  const [zone, setZone] = useState(zoneInAddress)

  useEffect(() => {
    const follow = () => setZone(zoneInAddress())
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])

  const visit = useCallback((next: ZoneId) => {
    if (next !== zoneInAddress()) window.history.pushState(null, '', `#${next}`)
    setZone(next)
  }, [])

  return [zone, visit]
}
