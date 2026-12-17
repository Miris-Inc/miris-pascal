import { Miris } from "@miris-inc/three";

// @miris-inc/three's declarations import its base class from "@miris-inc/core/index.ts", a path
// core's exports do not serve, so the statics Miris inherits are untyped in an installed package.
export const mirisInstance = () =>
  (Miris as unknown as { instance(): Promise<Miris> }).instance();
