/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public Web3Forms access key for the print-order form. */
  readonly VITE_WEB3FORMS_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
