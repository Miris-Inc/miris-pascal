# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-23

### Added

- Opt-in anonymous usage data. The **Miris** panel asks once, sends nothing until you choose **Share**, and has a checkbox to turn it off. USAGE_DATA.md lists what is sent.

## [0.1.1] - 2026-12-17

### Fixed

- **Place stream** in the **Miris** panel no longer stretches to fill the panel's height.

## [0.1.0]

First release of Miris for Pascal: stream Miris 3D assets into Pascal editor scenes.

- Paste a viewer key in the **Miris** panel to browse the assets it opens as thumbnails, a page
  at a time, with search by name.
- Place an asset on a floor, table or shelf with Pascal's own placement tool. Each stream is a
  `miris:stream` node that moves, rotates, duplicates, hides and saves with the project.
- Streams are depth-tested against the scene and drawn into Pascal's scene pass, so its
  post-processing treats them like any other geometry.
- The inspector shows a stream's asset ID, viewer key and status, with a **Frame stream** action.
- The floor plan draws each stream's footprint.
- The panel shows the plugin version for support diagnostics.
