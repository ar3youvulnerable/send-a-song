# Trouble Flower

A little flower shop for big feelings. Pick flowers, tie a ribbon, write a note, add photos, and send the bouquet to anyone with a link. Bouquets can also appear in a public Browse page, and there is a Support page for questions and messages.

The page is a single static HTML file. Shared data (bouquets and support messages) is stored in Upstash Redis through one small Vercel function.

## Project layout

```
trouble-flower/
├── api/
│   └── db.js          # Vercel function: stores and reads bouquets and messages
├── public/
│   ├── index.html     # the Trouble Flower page
│   └── shim.js        # lets the page talk to /api/db
├── package.json       # depends on @upstash/redis
└── README.md
```

## Deploy on Vercel

1. Put all the files above in a GitHub repository. Make sure `public/index.html` contains this line just above its main `<script>` tag:

   ```html
   <script src="/shim.js"></script>
   ```

2. On [vercel.com](https://vercel.com), choose **Add New → Project** and import the repository. Leave the build settings as they are.
3. Open the project's **Storage** tab, add **Upstash Redis** (the free plan is enough) and connect it to the project. Vercel adds the connection settings for you.
4. Redeploy once so the database settings take effect.

Your site is now live at `https://<your-project>.vercel.app`.

## How it works

- **Create:** choose up to 12 flowers, a ribbon colour and pattern, write a note, and optionally attach up to 3 photos (shrunk in the browser first).
- **Share:** each bouquet gets a link like `https://<your-site>/#n-abc123`.
- **Browse:** shows bouquets that were sent with "show it in the public Browse page" ticked. Private bouquets can still be opened by anyone who has the link.
- **History:** the bouquets you sent from the current device (kept in the browser's local storage).
- **Support:** an FAQ plus a public message board.

## The API

One endpoint, `/api/db`, with two collections: `notes` and `support`.

| Request | What it does |
| --- | --- |
| `GET /api/db?col=notes&limit=60` | Newest public bouquets (photos left out to keep it light) |
| `GET /api/db?col=notes&id=<id>` | One bouquet in full, including photos |
| `PUT /api/db?col=notes&id=<id>` | Save a new bouquet (JSON body) |
| `GET` / `PUT` with `col=support` | Same idea for support messages |

Server-side rules:

- Text, names, flower names, ribbon settings and photos are validated and trimmed.
- An existing bouquet can never be overwritten.
- Each visitor is limited to 30 posts per 10 minutes.
- Request bodies are limited to about 600 KB.

## Run it on your own computer (optional)

The Vercel setup needs a database, so it can't run on its own locally. Use the Node server instead:

1. Save `server.js` and your page as `index.html` in one folder.
2. Run `node server.js` (Node 16 or newer).
3. Open `http://localhost:3000`.

That version saves data in a `data.json` file next to the server.

## Good to know

- Anyone with a link can open a bouquet, and public bouquets and support messages are visible to everyone. Don't post anything private.
- There is no delete button yet. To remove a post, delete its keys (for example `notes:<id>`) in the Upstash console.
- The page keeps a copy of your sent bouquets in the browser, so History is per device.