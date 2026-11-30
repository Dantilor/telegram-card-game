/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string
  readonly VITE_API_URL?: string
  readonly VITE_DEV_INIT_DATA?: string
  readonly VITE_GNH_METRIKA_ENABLED?: string
  readonly VITE_GNH_VK_PIXEL_ENABLED?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
