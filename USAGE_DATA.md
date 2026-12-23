# Usage data

Miris for Pascal can report anonymous usage data to Miris. It is opt-in. The first time you open
the **Miris** panel, it asks "Help make Miris better?" with **Share** and **Don't share**. Until
you choose **Share**, the plugin sends nothing. This is stricter than the opt-out default most
tools use, where reporting is on until you turn it off.

Your answer is saved in your browser, not in the project, so it covers every project you open in
that browser and nobody else who opens them.

The Miris streaming runtime the plugin uses can also report streaming performance. That is
separate, and Miris controls it for each workspace. See
[What the streaming runtime can report](#what-the-streaming-runtime-can-report).

## Why we collect it

Usage data shows us which steps fail and how often, so we can fix what breaks. It also shows which
features get used, which tells us what to build next.

## What is sent

Each report is a list of entries. Every entry carries the same envelope:

| Field | Value |
| --- | --- |
| `name`, `type` | the event, from the tables below |
| `platform` | always `web` |
| `startTime` | milliseconds since the plugin loaded |
| `duration` | always `0` |
| `sessionId` | a random ID made each time the page loads the plugin; it is not stored |
| `entryId` | the entry's position in the session: 0, 1, 2 and so on |
| `targetId`, `targetType` | `pascal` and `integration`, or empty and `session` for the session entry |
| `data` | the event's own fields, below |

The first report of a session opens with these entries:

| Event | When | Data fields |
| --- | --- | --- |
| `session` (type `session`) | first report of a session | `absoluteStartTime`: when the session started, in milliseconds since 1970 |
| `configuration` (type `configuration`) | first report of a session | `integration` (`pascal`), `integrationVersion` (the plugin version), `host` (`pascal`), `hostVersion` (always empty; Pascal does not tell plugins its version), `os` (`darwin`, `windows` or `linux`, or empty for any other system), `installId` (see below) |
| `install` (type `lifecycle`) | first report after the install ID is created | none |

Then the events themselves:

| Event | When | Data fields |
| --- | --- | --- |
| `enable` (type `lifecycle`) | the Miris panel first opens in a session, or you choose **Share** | none |
| `sign-in` (type `lifecycle`) | a viewer key lists its assets in the panel, or you choose **Share** after it has; once for each key in a session | `destination` (`miris`), `method` (`viewer-key`) |
| `click` (type `interaction`) | you pick an asset, or choose **Place stream**, **Load more**, **Refresh**, or **Frame stream** on a stream that uses the panel's viewer key | `control` (`pick-asset`, `place-stream`, `load-more`, `refresh`, `frame-stream`), `view` (`panel` or `inspector`) |
| `error` (type `error`) | listing a viewer key's assets fails | `code`: `assets-failed`, or `assets-more-failed` for a later page |

## What is never sent

Your name, email or account, viewer keys, asset names or IDs, search text, the Pascal project or
anything in its scene, or error messages. An error is reported only as its code, never its text.

## The install ID and your IP address

A random install ID is created the first time a report is sent after you opt in, so reports from
one browser can be counted together. It is saved in your browser with your answer, under
`miris-pascal` in the editor site's local storage, and is not linked to your Miris account or to
a viewer key. Clearing the editor's site data removes it, and the next report starts a new one.
No install ID is created while you have not chosen **Share**, or while Miris has usage reporting
off for the workspace.

As with any web request, the server receiving the reports sees your IP address and your browser's
user agent, which names your browser and operating system. Nothing more is collected about you.

## Where it goes

Reports are sent as a GET request to a Miris pixel URL on the Miris content network, the same one
that serves stream data. After you choose **Share**, and once a viewer key has listed its assets,
the plugin asks `https://app.miris.com` for that URL, once a session for each key. Miris names it
in the response's `Miris-Config` header. That request carries the viewer key, as the asset listing
does, so Miris can answer for the key's workspace. It carries nothing else about you or the
project, and the reports themselves never carry the key. Reports are sent only while Miris has
usage reporting switched on for that workspace's integrations; otherwise the plugin drops them.
Changing the viewer key drops anything not yet sent under the old one.

## How to turn it off

Clear **Share anonymous usage data** at the bottom of the Miris panel. Anything not yet sent is
dropped. Check it again to turn sharing back on. The install ID stays saved, so later reports
count with earlier ones; clear the editor's site data to remove it.

## How to see what is sent

Open your browser's developer tools on the editor, go to the network panel and filter for the
pixel request. Its query has `v=1` and a `d` parameter. `d` is the report's entries as JSON,
gzipped and then base64url-encoded.

## What the streaming runtime can report

This is separate from the plugin's usage data, and the choice above does not change it.

The runtime starts with a project's first stream, so a project with no streams reports nothing.
Reporting is off unless Miris turns it on, which Miris sets for each workspace that owns a viewer
key. Each asset the runtime loads comes with that setting and the address to report to; until a
setting turns reporting on, the runtime keeps its entries in memory and sends none.

Where reporting is on, the runtime sends, under a random ID made for each browser tab session:

| Entry | Data |
| --- | --- |
| Configuration | the runtime package and version; for the view, its size and pixel ratio; for each stream, its asset ID, bounds and viewer key |
| Lifecycle | the runtime loading, and the page being hidden or shown again |
| Movement | the camera's position and rotation, and each stream's position, rotation and scale, as they change |
| Timing | how long the runtime took to start |
| Snapshot | averages over a period: frame time and rate, active streams, how much of each stream is drawn, cache and memory use |
| Error | the kind of streaming error and its message |

These reports go to the same Miris content network. Apart from the camera's movement, they record
nothing in the scene other than its Miris streams. They do not record what you click or where the
pointer is, or anything that names you or the Pascal project.

The plugin has no setting to turn the runtime's reporting off, and **Don't share** does not
change it. To ask whether it is on for your viewer keys, email
[support@miris.com](mailto:support@miris.com).

## Privacy policy

See the [Miris privacy policy](https://www.miris.com/privacy-policy).
