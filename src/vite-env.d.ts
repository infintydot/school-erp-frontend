/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_APP_BASE_DOMAIN: string;
  readonly VITE_DEFAULT_TENANT_SLUG?: string;
  readonly VITE_API_PROXY_TARGET?: string;
  readonly VITE_APP_NAME?: string;
  readonly VITE_HELP_GUIDE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
