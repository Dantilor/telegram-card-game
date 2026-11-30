/**
 * Explicit opt-in release gate for the VK pixel. Default OFF in every build.
 * Even when ON, VK is only offered/loaded after the VK-aware privacy edition is active
 * (see vkPixelPrivacy.ts) and the visitor gave a separate VK consent.
 */
import { isWebShell } from '../config/shell'

export function isVkPixelFeatureEnabled(): boolean {
  return isWebShell() && import.meta.env.VITE_GNH_VK_PIXEL_ENABLED === '1'
}