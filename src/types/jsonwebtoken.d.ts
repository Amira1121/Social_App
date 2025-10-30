declare module "jsonwebtoken" {
  import type { Buffer } from "node:buffer";

  export interface SignOptions {
    expiresIn?: string | number;
    jwtid?: string;
    [key: string]: unknown;
  }

  export interface VerifyOptions {
    ignoreExpiration?: boolean;
    [key: string]: unknown;
  }

  export function sign(
    payload: string | Buffer | object,
    secretOrPrivateKey: string,
    options?: SignOptions
  ): string;

  export function verify(
    token: string,
    secretOrPublicKey: string,
    options?: VerifyOptions
  ): string | object;

  const _default: {
    sign: typeof sign;
    verify: typeof verify;
  };

  export default _default;
}
