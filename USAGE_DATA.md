# Usage data

Miris for Pascal sends no usage data of its own. The Miris streaming runtime it uses can report
streaming performance to Miris, but only where Miris has turned that reporting on. This page
describes both.

## What the plugin sends

Only what it needs to work. When you paste a viewer key, the Miris panel asks
`https://app.miris.com` for the assets the key opens, a page at a time, with your search text.
Each stream then fetches its asset's data and thumbnail. None of these requests carries a user,
project or install ID.

## What the streaming runtime can report

The runtime starts with a project's first stream, so a project with no streams reports nothing.
Reporting is off unless Miris turns it on, which Miris sets for each workspace that owns a viewer
key. Each asset the runtime loads comes with that setting and the address to report to; until a
setting turns reporting on, the runtime keeps its entries in memory and sends none.

Where reporting is on, the runtime sends, under a random ID made for each browser tab session:

| Entry | Data |
| --- | --- |
| Configuration | the runtime package and version; for the view, its size and pixel ratio; for each stream, its asset ID, bounds and viewer key |
| Lifecycle | the runtime loading, and the page being hidden or shown again |
| Timing | how long the runtime took to start |
| Snapshot | averages over a period: frame time and rate, active streams, how much of each stream is drawn, cache and memory use |
| Error | the kind of streaming error and its message |

Reports go to the Miris content network, the same one that serves stream data. They do not record
what you click or where the pointer is, scene contents other than Miris streams, or anything that
names you or the Pascal project.

The plugin has no setting of its own to turn reporting off. To ask whether it is on for your
viewer keys, or to have it turned off, email [support@miris.com](mailto:support@miris.com).
