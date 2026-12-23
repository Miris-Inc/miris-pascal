# Miris for Pascal

Stream Miris 3D assets into scenes in the [Pascal editor](https://github.com/pascalorg/editor).

## What you can do

- Paste a Miris viewer key and browse the assets it opens, with search by name.
- Place an asset on a floor, table or shelf with Pascal's own placement tool.
- Move, rotate, select, hide and frame streams like any other object in the scene.

## Add Miris to Pascal

Pascal compiles its plugins into the editor, and its hosted editor and container image do not
include this one. Follow the [install guide](./INSTALL.md) to add it to a Pascal build you run.

Tested with Pascal 1.1.6.

## Use

1. Install the plugin for a project from **Plugins > Browse plugins**, then open the **Miris**
   panel and paste a viewer key.
2. Click an asset. It follows the cursor until you click a floor or the top of a table or shelf;
   Esc cancels. To stream an asset by hand, paste its ID and click **Place stream**.
3. Select a stream to edit its asset ID or viewer key, see its status, or use **Frame stream**.

The Miris runtime starts with a project's first stream, so installing the plugin costs nothing
until a stream is placed.

## Releases

Each version is a tagged commit of this repository, with a
[GitHub release](https://github.com/Miris-Inc/miris-pascal/releases) holding the same package.
See the [changelog](./CHANGELOG.md) for each version's updates.

## Support

- **Found a bug?** [Open an issue](https://github.com/Miris-Inc/miris-pascal/issues).
- **Anything else:** email [support@miris.com](mailto:support@miris.com).

You are welcome to fork, clone, and experiment with the source. We don't accept pull requests.

## Usage data

The plugin can report anonymous usage data to Miris. It is opt-in: the Miris panel asks once, and
nothing is sent until you choose **Share**. Separately, the Miris streaming runtime can report
streaming performance, only where Miris has turned that on for a viewer key's workspace. See
[USAGE_DATA.md](./USAGE_DATA.md) for what is sent and how to turn it off.

## License

Apache-2.0. See [LICENSE](LICENSE).
