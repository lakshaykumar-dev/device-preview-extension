# Device Preview

A Chrome extension that shows the site you are on as a laptop, a tablet and a phone, side by side on a canvas you can pan and zoom like a design tool.

All three devices run the real site with your normal Chrome cookies and storage, so if you are logged in, you are logged in on every device. Click a link on one device and the other two follow.

## Features

- **Three realistic devices:** a laptop with a notch and menu bar (1440 × 900), a tablet (820 × 1180) and a phone with a camera cutout (390 × 844).
- **Status bars that match the site:** each status or menu bar takes the site's `theme-color` (or its background colour) and shows a live clock.
- **Shared login and synced pages:** clicking a link, or a route change in a single-page app, is mirrored to the other devices.
- **Canvas you can move around:** drag the background to pan, or hold **Ctrl** and drag anywhere, including over a device. Ctrl + scroll zooms toward the cursor.
- **Jump buttons:** the Laptop, Tablet and Phone buttons in the right-side panel zoom straight to that device.
- **Focus mode:** shows one device at a time, sized to fill the window. Switch devices from the panel, and press Esc to go back to the side-by-side view.
- **Screenshot to clipboard:** the camera button at each device's top-left copies a high-resolution PNG of that device, frame and shadow included, on a transparent background. Paste it into Teams, Slack, a Claude chat or anywhere else. Open popups and menus stay in the shot.
- **Runs in the tab you're on:** click the extension icon on any website to switch that tab into preview, and click it again (or Exit) to go back.

## Install

The extension isn't on the Chrome Web Store, so you load it from the release zip. These steps also work in Edge (`edge://extensions`) and other Chromium browsers.

1. **Download** `device-preview-<version>.zip` from the [latest release](../../releases/latest).
2. **Unzip it** somewhere permanent, for example `Documents\device-preview`. Chrome loads the extension from this folder every time it starts, so don't delete or move it later.
3. **Open the extensions page:** type `chrome://extensions` in the address bar and press Enter.
4. **Turn on Developer mode** with the switch at the top-right.
5. **Load it:** click **Load unpacked** and select the unzipped `device-preview` folder, the one that contains `manifest.json`.
6. **Give it access to all sites:** click **Details** on the Device Preview card and set **Site access** to **On all sites**. Without this, most sites stay blank in the devices.
7. **Pin it:** click the puzzle-piece icon in the toolbar, then the pin next to Device Preview.

Now open any website and click the Device Preview icon.

### Update

1. Download the new zip and unzip it over the same folder, replacing the old files.
2. On `chrome://extensions`, click the reload icon on the Device Preview card.
3. Reload any open preview tabs.

### If something doesn't work

- **Devices stay grey:** check that Site access is set to **On all sites** (step 6). If that option is greyed out, your company's Chrome policy blocks it.
- **"Developer mode extensions" warning when Chrome starts:** this is normal for extensions loaded from a folder. Close it.
- **The icon is missing:** it's in the puzzle-piece menu; pin it (step 7).
- **The icon does nothing:** it only works on `http` and `https` pages, not on `chrome://` pages or the new tab page.

## Usage

| Action | How |
| --- | --- |
| Open or close the preview | Click the extension icon, or Exit in the panel |
| Pan | Drag the background, or hold Ctrl and drag anywhere |
| Zoom | Ctrl + scroll, or the + and − buttons in the panel |
| Go to a device | Laptop, Tablet or Phone button in the panel, or click the device's name |
| Show all devices | The Show all button, or Shift + 1 |
| Focus mode | The arrows button in the panel; Esc closes it |
| Screenshot | The camera button at the device's top-left |
| Reload all devices | The Reload button in the panel |

**Screenshot sharpness:** the image uses every pixel the window can show. If the device is shown smaller than full-window size, it is briefly enlarged for the capture and the view is put back. In Focus mode it is captured in place, with no blink.

## Permissions

| Permission | Why |
| --- | --- |
| `<all_urls>` host access | Show any site inside the device frames and capture the tab for screenshots |
| `declarativeNetRequest` | Remove `X-Frame-Options` and `Content-Security-Policy` headers, but only for frames inside the preview tab, so sites can be framed. The rule is removed when you leave the preview. |
| `clipboardWrite` | Copy screenshots to the clipboard |

Nothing is sent anywhere: there is no server, analytics or tracking.

## Limitations

- Devices change only the viewport size. The site still sees desktop Chrome, so sites that serve a separate mobile version based on the browser type will show their desktop version.
- Navigation syncs by URL. Scroll position, typed text and open menus are separate on each device.
- A few sites refuse to run inside a frame and may stay blank.
- Screenshot resolution is limited to your window size × screen DPI.
- The phone and tablet side buttons are not included in screenshots.

## Project files

```
manifest.json   extension manifest (MV3)
background.js   toolbar icon toggle, header-rule cleanup
content.js      runs only inside the device frames: reports URL, theme colour and the Ctrl key
viewer.html     the canvas, device frames and panel
viewer.js       pan and zoom, focus mode, navigation sync, screenshots
icons/          toolbar and store icons (16, 32, 48, 128 px)
INSTALL.txt     plain-text install steps, included in the release zip
```

---

Developed by Lakshay
