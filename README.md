# sendasong

Send someone a song with a handwritten-style message. Paste a Spotify or YouTube link, write a few words, and it shows up on a public feed, either with your name or anonymously.

Inspired by sites like sendthesong.

## Features

- Send a song with a message to a named person, or to "someone"
- Send with your name or anonymously
- Paste a Spotify or YouTube link and the player loads right away, so you can hear it before sending
- Songs play on the page (Spotify and YouTube embeds)
- Messages are shown in a kid-handwriting font, with each word slightly tilted
- Browse page with all messages, and a History page with the ones you sent
- Light and dark mode, and a mobile-friendly layout
- A single file with no build step and no dependencies

## Supported links

| Platform | Examples |
|---|---|
| Spotify | `open.spotify.com/track/...`, `/album/...`, `/playlist/...`, `/episode/...` |
| YouTube | `youtube.com/watch?v=...`, `youtu.be/...`, `youtube.com/shorts/...`, `music.youtube.com/watch?v=...` |

Spotify players give listeners who aren't logged in a 30-second preview. YouTube plays the full song.

## Project structure

```
sendasong/
├── index.html   # the whole site: HTML, CSS and JavaScript
└── README.md
```

## Run it locally

YouTube blocks its player on pages opened as a local file and shows **Error 153**. Serve the page from a local web server instead:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy

### Vercel
1. Push this repo to GitHub.
2. Go to [vercel.com](https://vercel.com), choose **Add New → Project**, and import the repo.
3. Leave all settings as they are and press **Deploy**.

### Other options
GitHub Pages and Netlify also work. Any host that serves the page over `https://` is fine.

## Storing messages

Right now messages are saved in each visitor's browser (`localStorage`), so everyone sees only their own messages. To make the Browse page public for all visitors, connect a backend such as Firebase, Supabase, or your own API.

In `index.html`, replace these two functions:

```js
async function loadAll() { /* fetch all messages from your backend */ }
async function saveOne(m) { /* send one new message to your backend */ }
```

Each message looks like this:

```js
{
  id: "1700000000000-ab12c",
  from: "Reese",        // sender name, can be empty
  to: "Kai",          // recipient name, can be empty
  anon: false,        // true if sent anonymously
  link: "https://open.spotify.com/track/...",
  msg: "your message",
  ts: 1700000000000   // timestamp in milliseconds
}
```

## Before going public

- Add moderation, since messages are public. At the least, add a way to report and remove messages.
- Add rate limiting or a captcha to stop spam.
- Messages are escaped before they are shown, so HTML in a message can't run. Keep this when you change the rendering code.
- Don't share private information in messages. The Support page says the same.

## Customizing

- **Fonts:** the handwriting font is Gaegu, with Patrick Hand as a fallback. Change `--kid` in the CSS.
- **Colors:** edit the variables at the top of the `<style>` block. The dark theme uses the `prefers-color-scheme: dark` block.
- **Message length:** change `maxlength="400"` on the message box.

## License

MIT. Use it however you like.
