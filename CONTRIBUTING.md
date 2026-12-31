# Working on the studio

Open `index.html` directly to browse the collection. Each file in `tools/` contains its own styles, scripts and license. The download menu is available when serving the gallery over HTTP or HTTPS.

## Change a tool

Make changes in the corresponding tool repository. Its README covers running the tests and using the underlying functions without the interface. Use synthetic media or the built-in examples for demos and bug reports. Please keep private recordings, account details and local paths out of screenshots.

## Rebuild a single HTML file

Place the source checkout next to this repository. For example, the same parent folder should contain `DownyiReal/` and `meshloom/`. From the studio directory, run the following with Node.js 20 or newer.

```sh
node bundle.js meshloom
node bundle.js --check
```

The first command replaces the local copy of that tool and updates the download size. It uses only local files. The check works without the source checkouts and verifies the license notice, inline script hashes and download links across the collection. The script hashes are part of each page’s Content Security Policy. Editing a bundled script directly would leave those hashes out of date.

Open the rebuilt HTML offline, exercise the controls, and check a real export. For interface changes, test the smallest layout at 320 CSS pixels and navigate with the keyboard. Refresh the gallery preview from the example if needed.

The seven tools use the MIT license in [tools/LICENSE](tools/LICENSE). The portfolio artwork is separate.
