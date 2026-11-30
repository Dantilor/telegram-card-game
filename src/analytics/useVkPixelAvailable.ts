import { useEffect, useState } from 'react'
import { isVkPixelFeatureEnabled } from './vkPixelFeature'
import { isVkPrivacyPublished } from './vkPixelPrivacy'

/** True only when the VK build flag is on AND the VK-aware privacy edition is active. */
export function useVkPixelAvailable(): boolean {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    if (!isVkPixelFeatureEnabled()) return
    let alive = true
    void isVkPrivacyPublished().then((v) => {
      if (alive) setOk(v)
    })
    return () => {
      alive = false
    }
  }, [])
  return ok
}