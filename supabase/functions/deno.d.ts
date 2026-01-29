/// <reference types="https://deno.land/x/types/index.d.ts" />

declare namespace Deno {
  export namespace env {
    export function get(key: string): string | undefined;
  }
}

declare const Response: typeof globalThis.Response;
declare const JSON: typeof globalThis.JSON;
declare const console: typeof globalThis.console;
declare const Error: typeof globalThis.Error;
