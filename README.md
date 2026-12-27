# Mesa TV Home

An independent English-language TizenBrew web application designed for Samsung UN65NU7200 / Tizen 4.0. No upstream dashboard source, artwork, or assets are included. No root, USB, firmware changes, or Tizen Studio needed for this module.

## Install on your TV (Wi-Fi)

1. Extract the ZIP on your computer. Open the extracted folder.
2. On GitHub, create a new **public** repository named `mesa-tv-home` (do not initialize with README).
3. Open the repository, choose **uploading an existing file** (or **Add file → Upload files**), and upload the files inside the extracted folder directly. The repository root must contain package.json, index-102.html, main-102.js, style.css, README.md, and LICENSE. Commit to the default branch.
4. Check that package.json is visible on the repository front page, not inside another directory.
5. Open TizenBrew on your TV. Developer Mode stays ON, and Host PC IP stays 127.0.0.1.
6. Module Manager → Add GitHub Module → type `YOUR-GITHUB-USERNAME/mesa-tv-home`. Do not include a URL or gh/ prefix.
7. Return to TizenBrew Home and open **Mesa TV Home (1.0.2)**.
8. Test weather, Settings, TizenTube, one installed streaming app, and HDMI before enabling automatic startup. Approve the Samsung TV remote permission prompt only if it identifies Mesa TV Home and you want to enable the app/HDMI controls.

## Controls

- Direction arrows and OK: navigate and activate.
- Yellow: settings.
- Red: refresh weather.
- Back: close a dialog or settings; from home it returns/exits when supported.
- Settings lets you choose a theme or HTTPS wallpaper image, enable/disable weather, select 12/24-hour time, scan apps, add manual TV app IDs, and hide unused inputs or apps. HDMI 4 is optional; disable it if your set has three inputs.
- Weather requests are sent only to Open-Meteo for approximate city coordinates in Las Cruces, New Mexico. Live data requires internet and compatibility with the provider's HTTPS connection. Time is taken from the television's clock; set the TV's time zone correctly.

## Startup (optional)

In TizenBrew, enable Mesa TV Home in Autolaunch Settings rather than the old dashboard. In Samsung Settings → General → Smart Features, try Autorun Last App ON and Autorun Smart Hub OFF (names may differ). Open the new dashboard and turn the TV off normally, then on. If Samsung refuses to resume homebrew applications, open TizenBrew manually. This is an app, not a replacement for Samsung's system launcher.

## Preview on Windows

With the ZIP extracted, open PowerShell in that folder and run `py -m http.server 8765 --bind 127.0.0.1` then open http://localhost:8765/ in your desktop browser. Press Ctrl+C in PowerShell to stop the preview. The TV-specific controls cannot operate the TV from this desktop preview.

## Compatibility and rollback

This uses conservative ES5 JavaScript and a TizenBrew application manifest. The package and mock UI logic were checked, but the physical UN65NU7200 and actual app launches/input switches/automatic startup have not been verified. App IDs are representative and vary by region, app version, and model. The TizenBrew and Samsung loopback commands are best-effort; Samsung may deny access. The module does not install streaming apps, change subscriptions, modify protected files, or require root. If something does not work, use Samsung Home/Source or TizenBrew's own module home, and leave autolaunch disabled. Remove only Mesa TV Home in Module Manager to roll back. Your existing Dutch dashboard remains separate.

## Version 1.0.1
Tries a verified private LAN IPv4 address and loopback for Samsung remote commands. Settings → TV connection lets you enter the TV's current local IP and test authorization. No credentials are sent externally. LAN authorization may still be refused by Samsung, and WSS may fail certificate validation; this update does not bypass certificate checks. Use Samsung Home/Source if the service remains unavailable.

## Version 1.0.2
Remote-friendly IP keypad with explicit arrow navigation and Save/Cancel, without using the Samsung text keyboard. Settings → TV Connection → Set TV IP address.
