# Your own articles

Every file in this folder is one article on the site, under **Our articles**. The newest one is the big cover of the front page for three days. Unlike the stories from other publishers, these pages are offered to Google and Google News, and they can carry ads.

## Write one

1. Open **[a new article](https://github.com/josuestfort/mondovelle/new/main/content/articles?filename=name-of-the-article.md&value=---%0Atitle%3A%20%0Adesc%3A%20One%20or%20two%20sentences%20that%20say%20what%20the%20article%20is%20about.%0Asection%3A%20World%0Aauthor%3A%20%0Aphoto%3A%20%0Acaption%3A%20%0A---%0AWrite%20the%20first%20paragraph%20here.%0A%0A%23%23%20A%20heading%0A%0AMore%20text.%0A)**. You need to be signed in to GitHub.
2. Give the file a short name. The name becomes the address: `troops-in-haiti.md` opens at `/articles/troops-in-haiti/`. Do not change it later, or links to the article break.
3. Fill in the lines at the top, write the text, and press **Commit changes**. The article is online about five minutes later.

To change an article, open its file, press the pencil, and commit again.

| Line | What it does |
|---|---|
| `title` | The headline. |
| `desc` | One or two sentences. They stand under the headline, on Google and in shared links. |
| `section` | World, Politics, Business, Science, Environment, Health or Culture. |
| `author` | Your name. Without it, the article is signed "Mondovelle". |
| `photo` | The big photo: see below. |
| `caption` | What the photo shows. |
| `credit` | Who took the photo, for a photo of your own. |
| `date` | Optional, such as `2026-12-22 15:30`, New York time. Without it, the time of publishing counts. With a later time, the article waits until then, and its photos are fetched beforehand. |
| `updated` | The time of a correction or an addition, written the same way. |
| `draft` | `yes` keeps the article off the site. Anyone can still read the file here, because this repository is public. |
| `lang` | The language of the text if it is not English, such as `fr` or `ht`. |
| `hashtags` | Two to four words for the Facebook page, one word each, such as `Haiti, SoupJoumou`. Without them, the post there gets the section as its hashtag. |

## Text

An empty line starts a new paragraph. `## Heading` makes a heading, `**bold**` makes bold text, and `- ` at the start of a line makes a list. A link looks like this: `[what the reader sees](https://address)`.

## Photos

A photo goes at the top (`photo`) or between two paragraphs, on a line of its own:

`![What the photo shows](name of the photo)`

The name can be one of these:

- **A photo of your own.** Upload it to the folder `content/photos` and use its file name. The site shrinks it, turns it the right way up, and removes the hidden notes that phones add, such as the place. Say who took it: `![What it shows | Name](file.jpg)`.
- **A photo from Wikimedia Commons.** Copy the name of the file from its page, such as `Panoramic View of Carrefour, Haiti.jpg`. The site fetches it, and adds its author and license. Photos without a free license are refused.
- **A picture from the site's library.** Use its `id` from `src/photos/library.json`.

Please do not take photos from news sites, Google Images or Facebook. They belong to someone, and Google closes ad accounts over them.

## If an article does not appear

The log of the latest build says why: [report.txt](https://github.com/josuestfort/mondovelle/releases/download/live/report.txt). Look for the line that names your file.
