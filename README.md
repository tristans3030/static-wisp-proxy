# DarkProxy

## Hosting

Publish the contents of `public` as the root of a static website. No Node.js
server, npm install, or build step is required. The site must use HTTPS, or
localhost for local development, because Scramjet uses a service worker.
Configure your static host to serve the actual asset files instead of rewriting
all requests to `index.html`.

For local testing, serve `public` as the web root, for example:

```powershell
python -m http.server 8080 --directory public
```

Open `http://localhost:8080`. Opening `index.html` directly as a file will not
work. VS Code Live Preview also works when opening `public/index.html` from the
workspace root.

The site has no password protection. It uses the public Wisp server at
`wss://anura.pro/wisp/`; that operator can observe proxied traffic. Its
availability is outside this project's control. To use a different Wisp server,
change `wispUrl` in `public/config.js`.

## Games catalog

Site owners can add games to `public/games.json`. It is an array of objects:

```json
[
  {
    "id": "local-game",
    "name": "Local game",
    "url": "/games/local-game/index.html",
    "thumbnail": "/games/local-game/thumbnail.png"
  },
  {
    "id": "remote-game",
    "name": "Remote game",
    "url": "https://example.com/game",
    "thumbnail": "https://example.com/thumbnail.png"
  }
]
```

Place hosted game files and their assets under `public`. Use a unique, stable `id` for each game; changing it disconnects players' saved edits. `thumbnail` is optional. Open Games from the sidebar bookmark. Games play inside the page, with controls to return to the catalog, enter fullscreen, or open the game in a new tab. Same-origin games load directly, while external HTTP(S) games use the proxy. External thumbnails load directly. Players can customize names and thumbnails locally in their browser; these edits do not change the catalog.
