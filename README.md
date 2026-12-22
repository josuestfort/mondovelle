# Mondovelle

A glossy daily news site with photos, converters, calculators and puzzles. It rebuilds itself every half hour, costs nothing to run except the domain, and needs no database or server.

## Put it online

1. **GitHub.** Create a free account and a new public repository. Put every file in this folder into it, including the hidden `.github` folder. The branch must be called `main`.
2. **Turn on the website.** In the repository: Settings, Pages, Source, choose **GitHub Actions**. Then Actions, Publish, **Run workflow**. A few minutes later the site is live at `yourname.github.io/repository`.
3. **Your own address.** Buy a domain from any registrar. In Settings, Pages, enter it under Custom domain and add the DNS records GitHub shows you. The site picks up the new address by itself on the next build.

From then on it updates at about 7 and 37 minutes past each hour. GitHub sometimes runs a little late. If a news source is down, the last good copy is used.

GitHub's terms rule out online shops and paid services on Pages and set a soft limit of 100 GB of traffic a month, which is roughly 100,000 visits here. When you get close to that, run `node build.mjs` and upload the `dist` folder to any host that serves plain files.

## Fill in `site.config.json`

| Setting | What it does |
|---|---|
| `name`, `tagline`, `description` | The site's name everywhere, and the text Google shows |
| `publisher` | Your name, email and country, for the About, Contact and Privacy pages. Google looks for these. |
| `city`, `timezone` | The default city, and when midnight falls for the daily puzzles |
| `adsense` | See below |
| `googleSiteVerification` | The code from Google Search Console, if you verify by HTML tag |
| `analyticsId` | A Google Analytics ID, such as `G-XXXX`. Optional. |
| `domain` | Only needed if you do not host on GitHub |

If you change the name, the first letter "o" in it becomes the marble.

## How stories work

Every headline opens on this site, in a reader that slides over the page. How much of an article appears depends on what its publisher allows:

- **The whole article:** Mongabay, Global Voices, the Electronic Frontier Foundation, KFF Health News, NASA and the Federal Reserve.
- **The opening, with one link to the rest:** The Conversation, which does not allow automatic republishing in full.

Each story names its author, publisher and license, and links to the original once, at the end. Those credits are a condition of the licenses. Please keep them.

Because the articles belong to their publishers, story pages tell Google not to list them. A site full of copied articles would be marked down, and its tools and explainers with it. To have a story listed, add your own comment: see `content/takes/README.md`.

A story stays readable for three weeks.

## Photos

The program looks up each story's subject on Wikipedia and Wikimedia Commons and uses a photo when its license is free. It leaves out portraits, flags, maps and logos. When nothing fits, it takes a picture from the small library in `src/photos`, or shows the section's marble. Every photo is credited where it appears and on the Photo credits page.

To add a picture to the library, put it in `src/photos` as `name-480.webp` and `name-960.webp` and describe it in `library.json`.

## Get found on Google

1. Add the site to [Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml`.
2. Expect the tool pages to bring the first visitors: conversions, countdowns, moon and sun times. New sites rarely rank for breaking news.
3. Write. Google ranks original work. One good explainer a week will do more than any setting here.

No one can promise a first-page position. What is already in place: a fast page, one clear title and description per page, structured data, a sitemap, clean links between pages, and a phone layout.

## Switch on the ads

Google does not allow ads on pages of copied or automatic content that nobody has reviewed. For that reason ads here appear on tools, games and explainers, on stories with your own comment, and on the front page only on days when you have written an editor's note.

1. Publish 15 to 20 explainers of your own first. Google often turns down sites with little original writing.
2. Apply at [AdSense](https://www.google.com/adsense). Put your ID in `publisherId`, in the form `pub-1234567890123456`. This also creates the `ads.txt` file Google asks for.
3. When you are approved, create four display ad units and paste their numbers into `slots`.
4. In AdSense, open Privacy & messaging and turn on the message for European visitors. Google requires a certified consent tool there, and this is the free one.

Ads on game pages sit well below the board, because Google asks for at least 150 pixels between the two.

## Write

- **An explainer.** Copy any file in `content/explainers`, rename it (the name becomes the address), and change the title, description, date and text. `icon` picks one of the pictures in `src/3d`; `tone` is blue, orange, green, gold or violet.
- **Today's note.** Edit `content/note.md`: set the date, write two or three sentences in your own words. Add a story's address after `link:` to put it in the middle of the front page.
- **Your view on a story.** See `content/takes/README.md`.

## Change the news

`feeds.json` lists the sources. Set `show` to `full` only where the license allows the whole article, and to `extract` everywhere else. Check a publisher's terms before adding it: many large papers, including the free feeds of some of the best known, forbid use on sites with ads.

## Files

`build.mjs` builds the site. `lib` gathers news and makes pages. `src` holds the design, artwork, tools and games. `data` keeps the last good copy of each source. Run `npm test` to check everything.

Fonts: Wix Madefor, SIL Open Font License 1.1 (see `src/fonts/OFL.txt`). Map: Natural Earth, public domain. The marbles and 3D icons were made for this site.
