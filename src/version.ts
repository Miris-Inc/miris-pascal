import manifest from "../package.json";

// Read from package.json, the one version file the release preparation bumps.
export const MIRIS_PASCAL_PLUGIN_VERSION: string = manifest.version;
