# Neovimium

A small Chrome extension for following links, scrolling, and finding text with Vim-style shortcuts. Press `f` to label visible links or `/` to search the page. Hold Shift when opening a link to keep your place in the current tab.

The translucent overlays fade away when dismissed and respect your system’s reduced-motion and reduced-transparency settings.

## Install in Chrome

1. [Download the ZIP](https://github.com/thamesgh/neovimium/archive/refs/heads/main.zip) and unzip it, or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the **extension** folder containing `manifest.json`.
4. Refresh any open tabs where you want to use Neovimium.

No build step or dependencies are required. After editing the extension, click the circular reload arrow on its card in `chrome://extensions`, then refresh the page.

## Keyboard shortcuts

### Follow links

| Key | Action |
| --- | --- |
| `f` | Show hints. Type a label in lowercase to follow its link. |
| `Shift+F` | Show hints and open the chosen link in a background tab. |
| `Backspace` | Undo the last letter of a multi-letter hint. |
| `Esc` | Dismiss hints. |

You can also start with `f` and hold Shift while typing a hint letter to open the link in a background tab.

### Scroll

| Key | Action |
| --- | --- |
| `j` / `k` | Scroll down / up. |
| `h` / `l` | Scroll left / right. |
| `d` / `u` | Move down / up half a screen. |
| `gg` / `G` | Jump to the top / bottom. |

### Find text

Press `/` and type a literal, case-insensitive query. The search bar shows the current match number and displays **Open ↵** when the match is inside a link.

| Key | Action |
| --- | --- |
| `↓` / `↑` | Go to the next / previous match, including links. |
| `Tab` / `Shift+Tab` | Go to the next / previous match. |
| `Enter` | Follow the matched link or advance to the next match. |
| `Shift+Enter` | Open the matched link in a background tab or move to the previous match. |
| `Esc` | Close search and clear highlights. |

## Try it locally

From the repository root, run the following command with Python 3 installed.

```sh
python3 -m http.server 8713 --bind 127.0.0.1 --directory test
```

Open the [practice page](http://127.0.0.1:8713/) in Chrome.

1. Press `f` and type the label for **Jump to the finish**. Press `gg` to return to the top.
2. Type `/orchid`, then press `↓` to select **Orchid garden**. Press `Shift+Enter` and check that a second tab opens in the background.
3. Click the text field and type `jkf/`. The letters should appear in the field without triggering shortcuts.

Stop the server with `Ctrl+C`.

## Page access and limitations

Neovimium reads links and text on HTTP and HTTPS pages locally. It does not send search queries or page contents to an external service. To use it on local files, enable **Allow access to file URLs** in the extension’s details.

Chrome restricts extensions on internal pages such as `chrome://extensions`. Neovimium works in the main document, targets standard links, and scrolls the page. It does not navigate inside iframes or independently scroll nested panels. Search phrases must fit within a single text node.
