# Mondovelle

Mondovelle is an independent news website at **[mondovelle.com](https://mondovelle.com/)**, online since December 2026. It brings together world news, news from Haiti, clear explainers, free tools such as converters and calculators, daily puzzles, and classic games such as dominoes, chess and solitaire.

This repository holds the program that builds its pages, several times a day and after every change. It needs no database.

## How it stays up to date

GitHub gathers the news, builds the site several times a day, and after every change, and leaves the finished pages in the "Live site" release of this repository. One small file on the web host, `update.php`, collects them. No passwords are stored anywhere, and nothing has to be uploaded again.

## Put it online

1. **Upload five files.** In Bluehost, open the File Manager and go to the folder of mondovelle.com. Upload `deploy/update.php`, `deploy/views.php`, `deploy/talk.php`, `deploy/play.php` and `deploy/push.php` there. Nothing else from this project belongs in that folder.
2. **Open the first one once.** Visit `https://mondovelle.com/update.php` and wait until it says "Mondovelle is online".
3. **If you want to remove comments yourself,** visit `https://mondovelle.com/talk.php` within an hour after the upload and choose a password. See "Comments" below.

From then on GitHub builds the site up to four times an hour and calls that address. GitHub often runs late or skips a turn. If a call gets lost, the browser of the next reader makes it. If a news source is down, its last good copy is used.

What `update.php` does in the folder: it writes the site's pages, pictures, styles and browser scripts, adds a marked block at the top of `.htaccess`, and removes files of its own that the site no longer uses. It leaves everything else alone and never writes PHP.

What `views.php` does: it counts how often each article is opened, for the number beside the eye. It counts a reader once per article in half an hour, leaves out search engines and other programs, and keeps nothing about the reader. The counts are in the folder `.htviews`. Without this file the site works as before and shows no eyes. To see whether it works, visit `https://mondovelle.com/views.php`.

What `play.php` does: it lets two people in different places play against each other. See "Online games" below. Without this file the site works as before and shows no button for it.

What `push.php` does: it sends a notification to the readers who asked for one when a new piece is out. See "Notifications" below. Without this file the site shows no bell.

**If something looks wrong:** open `update.php` again. It says in plain words what is missing. The log of the latest build is `report.txt` in the "Live site" release.

**Another domain or repository:** change `domain` in `site.config.json` and the addresses at the top of `deploy/update.php` and `deploy/talk.php`. **Another host:** any host with PHP 7.4 or newer works the same way. For a host without PHP, run `node build.mjs` and upload the contents of the `dist` folder; set `updater`, `views`, `comments` and `online` to `""` first.

## Fill in `site.config.json`

| Setting | What it does |
|---|---|
| `name`, `tagline`, `description` | The site's name everywhere, and the text Google shows |
| `publisher` | Your name, email and country, for the About, Contact and Privacy pages, and for the hidden facts that Google reads. This puts your name on no article: an article carries it only with its own line `author`. |
| `city`, `timezone` | The default city, and when midnight falls for the daily puzzles |
| `adsense` | See below |
| `others` | From the day in `from` on, your own work fills the site: the front page shows it first, and at most `max` stories of other publishers stay, in one short list and in their sections. Since December 30, 2026 `max` is 0 and `events` is `false`: no copied stories and no summaries by Wikipedia, because Google AdSense wants pages that are not copied from other sites. The program still reads those sources, but only to give the news desk its leads. `description` is the text that Google then shows. Remove the line to go back to the full news. |
| `googleSiteVerification` | The code from Google Search Console, if you verify by HTML tag |
| `analyticsId` | Your Google tag: `GTM-XXXX` (Tag Manager, with Google Analytics inside it) or `G-XXXX` (Google Analytics alone). Optional. |
| `domain` | The site's address. Everything Google sees is built from it. |
| `updater` | The address of the file that collects new builds on the web host |
| `views` | The address of the file that counts views on the web host. Set it to `""` to hide the eyes. |
| `comments` | The address of the file that keeps the comments on the web host. Set it to `""` to take the comments off the site. The file keeps them. |
| `commentRules` | How comments are handled. See "Comments" below. |

If you change the name, the first letter "o" in it becomes the marble.

## Comments

Readers can write under your own articles, the news pieces, the posts about Haiti and the explainers. The stories of other publishers take no comments, because they leave the site after a few days. The number of comments stands beside a bubble, next to the eye. On cards it appears with the first comment.

**Comments appear at once.** Nobody has to approve them. `commentRules` in `site.config.json` says how it works, and a change there needs no new upload:

| Setting | What it does |
|---|---|
| `approve` | `false`: a comment appears at once. `true`: it waits until you press Publish on your page. For that, choose a password first (see below). |
| `most` | How many comments one reader may send in ten minutes and in half a day, and how many the whole site takes in an hour |
| `hide` | Comments that have to go. `node tools/comments.mjs hide "Name" "The whole text"` adds one. The list holds only a fingerprint, no word of the comment. |
| `refuse` | Crude insults that are refused, as whole words. `node tools/comments.mjs words` shows them, `node tools/comments.mjs refuse word` adds one. |

What the file on the host turns away by itself: programs and other websites, web and email addresses, telephone numbers, those insults, the same comment twice, and floods of messages. A comment has up to 2,000 characters. It is shown as plain text, whatever someone types. Google's rules for ads also hold for comments, so look at them now and then.

**Your page is `https://mondovelle.com/talk.php`.** With a password you see all comments there and can remove them with one press. If you enter your email address, you get a message when there is a new comment: one message, however many come in, until you have opened the page again. You can choose the password only within an hour after the upload of the file, because only you know that the file is new. Without a password, comments work all the same.

**If you forget the password:** open the File Manager, press Settings and tick "Show Hidden Files". Delete the file `.ht-owner.json` in the folder `.htcomments`, upload `talk.php` again and open your page within the hour. The comments stay.

Everything stays on the web host, in the folder `.htcomments`: the name, the text and the time of each comment, and for less than a day a scrambled form of the sender's address. Nothing of it comes into this repository. The rules for readers are on the Terms page, and the Privacy page says what is kept.

## News about Haiti

Under **Haiti**, a scheduled task prepares a new post once a day: it looks for news, reads the reports and writes a draft. You read each one. It goes online after your yes, and the build leaves out any post that you have not approved. Posts are signed "Mondovelle", and with your name only when you ask for it.

- **The rules** for these posts are in `content/haiti/RULES.md`. A program checks each post (`lib/haiti.mjs`): at least two different sources, one of them trusted, no long quotations, no repetition. A post that fails, or that has no approval, is not shown.
- **Photos** come from the list `content/haiti/photos.json`, with captions that say what is shown and when.
- **To remove a post**, delete its file in `content/haiti`. **To stop or slow down the posts**, change the scheduled task in Claude.
- **Your own articles** stay separate, in `content/articles`. An article with the line `topic: Haiti` also appears under Haiti.

## News of the day

A second scheduled task prepares twelve short pieces a day: one for every section (World, Politics, Business, Science, Environment, Health and Culture), and five more from the regions of the world that have waited longest. You read them. The ones that you approve go online; the build leaves out any other. They are signed "Mondovelle", and with your name only when you ask for it.

- **The rules** are in `content/news/RULES.md`. The same program checks each piece (`lib/haiti.mjs`), and `node tools/news.mjs` prepares, checks and publishes them.
- **On the site**, the piece of the day leads its section, and **News by day** (`/news/`) lists them all.
- **To remove a piece**, delete its file in `content/news`. **To stop or slow down the pieces**, change the scheduled task in Claude.

## Breaking news

When something large has just happened, the site can carry a short first report. Send Claude one line about the event, and it writes the report, shows it to you and asks. After your yes, the site has it about a minute later. A third scheduled task, "Breaking news for Mondovelle", also looks for such events every three hours, from 7:34 AM to 10:34 PM, New York time. When there is nothing, it writes nothing.

- **On the site**, the newest breaking piece stands first on the front page with a red label, and a red line leads to it from every other page. This ends by itself six hours after the piece went online or was last updated, and after 24 hours at the latest.
- **The rules** are in `content/news/BREAKING.md`: two trusted sources, what is certain, and what is not known yet. `node tools/news.mjs pulse` shows what stands on the site and how such a piece looks.
- **For your own article**, write the line `breaking: yes` at its top. Take the line out, and the label is gone.
- **To look more or less often, or not at all**, change the scheduled task in Claude.

## Weather

The Haiti page and the World page show the weather now and for seven days: eleven cities in Haiti, 18 around the world, and any of the site's other cities from a list. The forecast comes from MET Norway (free, CC BY 4.0) with every build. When a page is more than twelve hours old, the reader's browser asks for a newer one. The cities are in `src/js/lib/forecast.js`.

## How stories work

Every headline opens on this site, in a reader that slides over the page. How much of an article appears depends on what its publisher allows:

- **The whole article:** Mongabay, Global Voices, the Electronic Frontier Foundation, KFF Health News, NASA and the Federal Reserve.
- **The opening, with one link to the rest:** The Conversation, which does not allow automatic republishing in full.

Each story names its author, publisher and license, and links to the original once, at the end. Those credits are a condition of the licenses. Please keep them.

Because the articles belong to their publishers, story pages tell Google not to list them. A site full of copied articles would be marked down, and its tools and explainers with it. To have a story listed, add your own comment: see `content/takes/README.md`. Your own articles are listed from the start.

A story stays readable for three weeks.

## The page on Facebook

Every new piece of ours also appears on the Facebook page "Mondovelle", as a photo with the approved title and description, the first part of the text, two to four hashtags and the address of the full story at the end. Buffer publishes there, and a scheduled task fills it twice a day. `node tools/facebook.mjs FILE` decides what is new and when it goes out. The rules are in `content/FACEBOOK.md`.

## Photos

The program looks up each story's subject on Wikipedia and Wikimedia Commons and uses a photo when its license is free. It leaves out portraits, flags, maps and logos. When nothing fits, it takes a picture from the small library in `src/photos`, or shows the section's marble. Every photo is credited where it appears and on the Photo credits page.

To add a picture to the library, put it in `src/photos` as `name-480.webp` and `name-960.webp` and describe it in `library.json`.

## Get found on Google

1. Add the site to [Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml`. Google finds the news sitemap by itself, through `robots.txt`.
2. Expect the tool pages to bring the first visitors: conversions, countdowns, moon and sun times. New sites rarely rank for breaking news.
3. Write. Google ranks original work. One good article or explainer a week will do more than any setting here.

**Who you are, in the same words everywhere.** The page About, the foot of every page and the hidden facts for search engines say the same thing about the site (`lib/html.mjs`, from `site.config.json`). Where such facts are missing, the AI answers above the search results guess, and may describe another address in place of the site.

**One address for every page.** Addresses that also belong to the site are listed under `otherAddresses` in `site.config.json`. Once such an address is connected to the site's folder at the web host, a line at the top of every page sends its visitors to the right one. A permanent redirect at the web host does the same earlier and more surely.

The same line leads from `http://` to `https://`. The web host can do this too (in cPanel: Domains, "Force HTTPS Redirect").

The dates in `sitemap.xml` are true: `lib/dates.mjs` moves the date of a page only when its words or links change, and keeps its notes in `data/cache/dates.json`. `robots.txt` closes nothing. The few files that are no pages, such as `views.php`, tell search engines themselves not to list them.

In Search Console, "Excluded by noindex" is right for stories of other publishers, short event notes, the photo credits, saved stories, and the newest month of a list as long as it only repeats `/haiti/` or `/news/`. Every open page should have at least three other open pages that lead to it (a test checks this); Google finds and rates a page better when others lead to it.

**Are they let in?** Once a day `deploy/robots.mjs` opens a few pages under the names of Google, Bing, ChatGPT, Perplexity and others, because web hosts sometimes turn such visitors away and tell nobody. The line "Robots:" in the report says how it went.

**Pictures.** `python3 art/cover.py` draws the picture that Facebook and WhatsApp show for the front page, and in `art/out` the cover and the profile picture of the page on Facebook.

**Favorites on Google.** Readers can choose the websites that they want to see first. Google then shows them more often among its top stories and in its AI answers, with a badge. With `favorites` set to `true` in `site.config.json`, a button for this stands below every article. Before that, sign in to Google, open `https://www.google.com/preferences/favorites?q=mondovelle.com` and see whether Google already lists the site.

**Other pages about the site,** such as its page on Facebook, belong into the list `profiles` in `site.config.json`. They then stand at the foot of every page, on the page About and in the hidden facts, and help Google to understand that the name is a name and no typing error.

No one can promise a first-page position. What is already in place: a fast page, one clear title and description per page, structured data, a sitemap, clean links between pages, and a phone layout.

## Switch on the ads

Google does not allow ads on pages of copied or automatic content that nobody has reviewed. For that reason ads here appear on tools, games, explainers and your own articles, on stories with your own comment, and on the front page only on days when you have written an editor's note.

1. Publish 15 to 20 articles or explainers of your own first. Google often turns down sites with little original writing.
2. Apply at [AdSense](https://www.google.com/adsense). Put your ID in `publisherId`, in the form `pub-1234567890123456`. This creates the `ads.txt` file, and the line on every page, by which Google sees that the site is yours.
3. When you are approved, create four display ad units and paste their numbers into `slots`.
4. In AdSense, open Privacy & messaging and turn on the message for European visitors. Google requires a certified consent tool there, and this is the free one.

Ads on game pages sit well below the board, because Google asks for at least 150 pixels between the two.

## Put an article at the top on certain days

In `site.config.json`, `"top"` names an article and its days: `{ "path": "/articles/…/", "from": "2026-12-31", "to": "2027-01-01" }`. From midnight of the first day to the end of the last one it is the big cover of the front page. Only breaking news goes before it.

## Mondo GT, the racing game

The page is `/games/mondo-gt/`. It loads `src/gt/mondo-gt.js` only when somebody presses Play. That file is built from the folder `game`, which has its own README. The car model is by Eric Chadwick (CC BY 4.0); his credit has to stay in the menu, on the page and in the credits.

## Board and card games

Dominoes, chess, checkers, Ludo, Crazy Eights, mahjong solitaire and solitaire. Each has a page of its own under `/games/`; the list with names and colors is `BOARD` in `lib/html.mjs`, and the rules and tips that people read are in `lib/pages/board-texts.mjs`.

- **Rules** are in `src/js/lib`: `chess.js`, `checkers.js`, `ludo.js`, `eights.js`, `mahjong.js`, `solitaire.js`, `dominoes.js`. They know nothing about the page, so `test/board.test.mjs` and `test/dominoes.test.mjs` can check them.
- **What the page shows** is in `src/js/m`, with the shared parts in `table.js` (frame, buttons, windows, sounds), `board.js` and `duel.js` (chess and checkers), and `cards.js`. The design is `src/css/play.css`, which only these pages load.
- **The computer player** for chess and checkers works in a worker of its own (`brain.js`). `LEVELS` in `chess.js` and `checkers.js` sets how strong each level is.
- **Pictures** are in `src/play`. They come from the scripts in `art`, which need Python with Blender (`pip install bpy`).
- **Solitaire** deals only the 2,771 deals between 1 and 4,096 for which `art/solve.c` found a way to win. Every mahjong board is laid so that it can be cleared.
- Uno is a brand of Mattel. Its name and its cards must not appear on the site; Crazy Eights is the older game with the same idea.

## Online games

Dominoes, chess, checkers, Ludo and Crazy Eights can be played by two people in different places. One presses "Play with a friend online" below the table and sends the link; the game starts when the other one opens it. "Play whoever comes" brings two strangers together. The two can only send each other ready-made phrases, so there is nothing to watch over.

**It needs `deploy/play.php` on the web host.** The builder looks for it, at most four times an hour, and adds the button to the pages once `https://mondovelle.com/play.php` answers `{"on":true}`. From then on the button stays (the builder remembers it in `data/cache/online.txt`).

**How it works:** the web host keeps one list of moves for each game and knows no rules. Both pages ask for what is new, every 1.3 seconds while the other one is to move, and check that move themselves. Each entry in the list carries a random number from the host; dice and cards come from it, so nobody can choose them. A page that is loaded again reads the whole list and is back at the table. The code is in `src/js/lib/far.js`.

**Settings** (`onlineRules` in `site.config.json`, no new upload needed): `off` closes online games, `games` says which ones, `most` limits new games (from one address in ten minutes, in half a day, and all games together), and `pace` is how often the pages ask, in thousandths of a second (while the other one is to move, and otherwise). If the host ever becomes slow, raise `pace`.

**What is kept:** the moves, in the folder `.htgames`, without names. An unused invitation goes after a day, a game seven days after its last move.

## Notifications

A visitor taps "Notify me" once, and the browser asks for permission. From then on that phone or computer shows a short notification when a new piece is out, also when the site is closed. The bell at the top of every page changes the subjects (everything, only Haiti, only breaking news) or turns it off.

**It needs `deploy/push.php` on the web host.** The builder looks for it, at most four times an hour, and adds the bell once `https://mondovelle.com/push.php` answers `{"on":true}` (it remembers that in `data/cache/push.txt`). If the host lacks something, the report of the build says what.

**What is announced:** your own articles, explainers, the post about Haiti, the news of the day and breaking news; never stories from other publishers. After every build `deploy/notify.mjs` asks the web host to tell the readers. The host remembers what it has told already, so nothing goes out twice. Several pieces at once are one notification: the most important title, and how many more there are.

**Not too often:** `pushRules` in `site.config.json`. `day` is the most notifications a day, `gap` the minutes between two, `quiet` the hours without any, on the clock of New York. What has to wait goes out in the morning. Breaking news keeps to none of these. `off: true` switches everything off, `most` is the longest list the host keeps, and `often` how many new readers one connection may bring in ten minutes and in half a day. A change needs no new upload.

**iPhone and iPad:** Apple shows notifications only from websites on the Home Screen. The bell explains the three steps there. Inside other apps, such as Facebook, there are none at all; there the bell says how to open the page in the browser.

**Where the list is:** in the folder `.htpush` on the web host: for each reader the mailbox at the maker of the browser, two keys, the subjects and the day. No names and no email addresses. The secret key of the site is in the same folder. **Do not delete it:** without that key nobody on the list can be reached any more, and every reader would have to turn the bell on again. How many readers there are stands in the report of every build (`report.txt` in the release `live`).

## Write

- **An article.** See `content/articles/README.md`. Your articles have their own page, a place on the front page, and a sitemap for Google News.
- **An explainer.** Copy any file in `content/explainers`, rename it (the name becomes the address), and change the title, description, date and text. `icon` picks one of the pictures in `src/3d`; `tone` is blue, orange, green, gold or violet.
- **Today's note.** Edit `content/note.md`: set the date, write two or three sentences in your own words. Add a story's address after `link:` to put it in the middle of the front page.
- **Your view on a story.** See `content/takes/README.md`.

## Change the news

`feeds.json` lists the sources. Set `show` to `full` only where the license allows the whole article, and to `extract` everywhere else. Check a publisher's terms before adding it: many large papers, including the free feeds of some of the best known, forbid use on sites with ads.

## Files

`build.mjs` builds the site. `lib` gathers news and makes pages. `src` holds the design, artwork, tools and games. `deploy` packs the site and hands it to the web host. `data` keeps the last good copy of each source. Run `npm test` to check everything.

Fonts: Wix Madefor, SIL Open Font License 1.1 (see `src/fonts/OFL.txt`). Map: Natural Earth, public domain. The marbles, the 3D icons and the pieces, cards and tiles of the games were made for this site. The Chinese characters on the mahjong tiles were drawn after the font Yuji Boku, SIL Open Font License 1.1.
