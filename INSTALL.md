# Install Miris for Pascal

Stream Miris 3D assets into scenes in the Pascal editor.

**Requires** Pascal 1.1.6 (the version it is tested with) and a Miris viewer key. Pascal compiles
its plugins into the editor, so the plugin is added once to a Pascal build; after that, anyone
editing a project in that build can turn it on. There is no server route, secret or token store.

Pascal's hosted editor at editor.pascal.app and its container image do not include the plugin.
Add it to a build you run from [Pascal's source](https://github.com/pascalorg/editor).

## Install

These steps are for whoever maintains a Pascal build: a self-hosted deployment, a fork, or an app
that embeds Pascal's packages. They start from a checkout of Pascal's source.

1. **Pin the release.** Add the plugin to `apps/editor/package.json`, pinned to the exact commit
   of a [release](https://github.com/Miris-Inc/miris-pascal/releases), the one its tag points at:

   ```json
   {
     "dependencies": {
       "@miris-inc/pascal": "github:Miris-Inc/miris-pascal#<40-character-commit-sha>"
     }
   }
   ```

   Then add its two Miris peers from npm, each pinned to the exact version that release's
   `package.json` lists under `peerDependencies`:

   ```bash
   bun add --exact @miris-inc/three@<version> @miris-inc/core@<version>
   ```

   Commit the resulting `bun.lock` change. Do not track `main` or a tag, and do not use a version
   range for the peers: `@miris-inc/*` versions carry commit hashes, and a range can pull in
   streaming or rendering changes with nothing in the diff to show it.

2. **Register Miris before bootstrap.**

   ```ts
   import { extendPluginDiscovery } from "@pascal-app/core";
   import { registerEditorHostPanel } from "@pascal-app/editor";
   import { registerViewerPresentation } from "@pascal-app/viewer";
   import { mirisHostPanel, mirisPlugin, mirisPresentation } from "@miris-inc/pascal";

   extendPluginDiscovery(async () => [mirisPlugin]);
   registerEditorHostPanel(mirisHostPanel);
   registerViewerPresentation(mirisPresentation);
   ```

   Use `extendPluginDiscovery` so existing plugins remain registered. Miris is uninstalled by
   default and uses Pascal's existing project-level installation state.

3. **Include the plugin source.**

   - Add `@miris-inc/pascal` to `transpilePackages`.
   - Add this Tailwind source in `apps/editor/app/globals.css`:

     ```css
     @source "../../../node_modules/@miris-inc/pascal/src";
     ```

   - Allow the Miris viewer API, `https://app.miris.com`, in `connect-src`, and the hosts of the
     stream data and thumbnail URLs it returns in `connect-src` and `img-src`.
   - Allow WebAssembly in `script-src` (`'wasm-unsafe-eval'`); the streaming runtime is a
     WebAssembly module.

4. **Check it.** Run `bun install` and `bun dev`, open `http://localhost:3002`, install Miris for
   a project, paste a viewer key, and check:

   - The panel lists the key's assets as thumbnails, and search finds an asset by name.
   - A picked asset follows the cursor and rests on a floor or a table top; Esc cancels.
   - Placed streams move, rotate, duplicate, undo, hide, save, reload and frame normally.
   - Streams are hidden behind walls and furniture in front of them.
   - The inspector shows the stream's status, and a wrong key or asset ID stays at Waiting.
   - Uninstalling and reinstalling Miris does not remove placed streams.
   - The panel header shows the plugin version.
   - The panel asks once whether to share usage data, and afterwards shows the
     **Share anonymous usage data** checkbox with your answer.

   Run Pascal's normal type-check, tests and production build before merging.

### Updating

A new release does not update Pascal automatically:

1. Update the pinned commit, the two pinned peer versions and `bun.lock`.
2. Run CI and the checks in step 4.
3. Merge and deploy your Pascal build.
4. People receive the new plugin on refresh or their next app load.

Keeping the same plugin ID preserves each project's installed state and its placed streams.

## Use

1. Install the plugin for a project from **Plugins > Browse plugins**, then open the **Miris**
   panel and paste a viewer key.
2. Click an asset. It follows the cursor until you click a floor or the top of a table or shelf;
   Esc cancels. To stream an asset by hand, paste its ID and click **Place stream**.
3. Select a stream to edit its asset ID or viewer key, see its status, or use **Frame stream**.

## Where things are kept

Each stream is a `miris:stream` node in the scene, saved with the project like any other node.
It holds an asset ID and a viewer key, which the person editing the project pastes into the Miris
panel. Because the viewer key is saved with the project, anyone who can open the project can
stream its assets. Pascal needs no Miris account, API key or OAuth client.

- **Use a scoped viewer key.** Create the key in the Miris portal scoped to the assets the project
  shows. A key with an empty scope opens every asset in the workspace, and anyone who opens the
  project can list them all in the Miris panel.
- **Viewer keys expire.** When a project's key expires, its streams stop drawing and stay at
  Waiting. Paste a new key into each stream's inspector, or place the streams again with a new
  key.

## Things to know

- **Usage data.** The Miris panel asks each person once whether to share anonymous usage data,
  and the plugin sends none until they choose **Share**. Separately, the Miris streaming runtime
  can report streaming performance to Miris for each viewer key whose workspace Miris has turned
  that on for. Both cover the people using the editor, not the person who installed the plugin,
  so mention them in your deployment's privacy notice. They go to the stream data hosts the
  `connect-src` rule in step 3 already allows. [USAGE_DATA.md](USAGE_DATA.md) lists what is sent;
  email [support@miris.com](mailto:support@miris.com) to ask whether the runtime's reporting is on
  for your keys. The person's answer in the panel does not change it.

- **three.js version.** Pascal runs three.js 0.187, but `@miris-inc/three` declares
  `>=0.182.0 <0.186.0`, so installing warns about the peer range. The plugin was tested on 0.187.
- **After transparents.** three.js has no hook between opaques and transparents, so streams land
  after Pascal's transparents rather than before them.
- **No TRAA jitter, no velocity.** Streams are drawn unjittered and write no velocity, so Pascal's
  temporal AA treats them as static.
- **Snapshots and thumbnails.** Streams draw in the live 3D view only. Pascal's snapshots and
  project thumbnails render through their own camera and show no streams, whatever the
  background or ambient occlusion setting.
- **Post-processing off.** If Pascal renders without its post-processing, because the editor
  disables it or its pipeline fails to build, streams do not draw.
- **No failure shown.** A stream that cannot load, from a wrong key or a wrong asset ID, stays at
  Waiting rather than reporting that it failed.
- **Signing in.** The editor takes a pasted viewer key. Signing in to Miris and minting a viewer
  key scoped to the project's assets are not built.
- **Selection box and fit.** Bounds are the asset's streaming bounds, which can be looser than what
  is visible. A large asset may be refused a table it would visibly fit on, and a stream is
  fitted as a 0.5 m box until its bounds load.
- **Resting point.** A stream rests by its origin, not the bottom of what it draws, so an asset
  whose origin is not at its base floats above, or sinks into, what it rests on.
- **Plan footprints.** A stream's size arrives from bounds only the 3D view loads, so the plan
  draws a 0.5 m square until the stream is next edited with the 3D view open.
- **Esc closes the panel.** Cancelling a placement with Esc also closes the Miris panel.

## Uninstall

To turn Miris off for one project, uninstall it from **Plugins**. This does not remove the
project's placed streams. To remove it from Pascal, reverse the steps
under [Install](#install) and remove the three packages.
