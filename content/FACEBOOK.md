# Our pieces on the Facebook page "Mondovelle"

On December 29, 2026 Josué asked that every new piece of Mondovelle appears on the Facebook page by itself. Buffer publishes there. A scheduled task looks twice a day, at 8:42 in the morning and in the evening (New York time), what is new.

## What goes there

- Only pieces that are online on mondovelle.com: news, articles and explainers. Josué has read and approved each of them before. Besides these, two riddles a day with a picture (Josué's wish of December 31, 2026; how they are made stands in the scheduled task). Nothing else, no text of its own, no comment, no answer to a comment.
- Only the page **Mondovelle**. Buffer also knows other pages of Josué. They have nothing to do with this and are never touched.

## What a post looks like

"Use a photo as illustration separated from the article and then put the link to the full story at the end" (Josué, December 29, 2026). So a post is a photo, not the card of a link, and below it stand, in this order:

1. The title and the description of the piece, exactly as he approved them.
2. The first part of the piece itself: the opening and the first section, with its heading.
3. What the photo shows and who took it, with its license. The photos are free to use because the photographer is named, so this line is never left out.
4. Two to four hashtags.
5. The link to the full story.

The second point is Josué's wish of December 30, 2026: "When posting on Facebook add more text in the post to help people understand more". The program takes whole paragraphs from the top of the piece, up to 1,500 characters, about 250 words. If the opening and the first section are shorter than 600 characters, it goes on with the next one. Breaking news is short and stands there completely, with what nobody knows yet. The rest of the piece stays on the site. The numbers are in `PART` in `lib/facebook.mjs`.

Not one other word is added or changed.

News without a photo does not go there. Josué's wish of December 30, 2026: "Always post news with a related photo that pokes people curiosity". The program names such a piece, and it is planned as soon as it has a photo (part 5 of the rules in `content/news` and `content/haiti`), as long as it is not older than 36 hours. Only explainers, which have no photo, show the card of their link.

## Links

Every post ends with the link to the full story. Josué wrote on December 29, 2026: "My page has no limit".

This matters because Facebook allows many pages without a paid plan only eight posts with a link in a month, counted from the first of the month. Its help page ["About links in organic Facebook Page posts, reels and comments"](https://www.facebook.com/help/1929252614431792), read on the same day, also says that the limit may not hold for all pages.

If Facebook ever refuses posts because of their links, the program shows the refusal with its reason. Then `facebook.links` in `site.config.json` becomes 8. From that moment the links go to breaking news, Haiti, articles and explainers, spread over the month, and every other post ends with "Full story on Mondovelle. The link is at the top of our page." We keep to Facebook's rule: no hidden or shortened addresses, no links in comments.

## Hashtags

Josué asked for them on December 29, 2026: "can you add hashtags so it may be discovered on its own". They stand in the line `hashtags` at the top of every new piece, and whoever writes the piece chooses them (part 3 of the rules in `content/news` and `content/haiti`). A piece without that line gets its subject, such as #Haiti #Culture.

Never more than four, and only words that fit the piece. Facebook itself [advises](https://creators.facebook.com/blog/cracking-down-on-spammy-content) five at the most, and shows posts with a flood of hashtags, or with unfitting ones, to fewer people.

## When

`node tools/facebook.mjs FILE` decides it. FILE is Buffer's list of the posts on the page, saved to a file. The program takes our pieces and their photos from the report of the latest edition on GitHub. It

- leaves out what is on the page or waiting in Buffer already, and what is older than 36 hours,
- puts breaking news first, then Haiti, then articles, then the news of the day. If one piece cannot wait, `facebook.first` in `site.config.json` names it by its address, such as `/articles/its-name/`, and it goes before all others,
- leaves 60 to 110 minutes between two posts, between 7:30 AM and 8 PM. The hours after that belong to the post about Haiti, which is usually approved in the evening. What does not fit into a day goes out the next morning from 7:30 AM on, one hour apart. In this way four pieces of news, one post about Haiti and two riddles fit into each day, with room to spare,
- plans no more than the ten posts that a free Buffer account keeps waiting.

If it says `NOTHING TO POST`, there is nothing to do. Without Buffer's list, or with an empty one, nothing is planned, because then nobody knows what is on the page already.

## If something is wrong

- Facebook refuses a post: the next run plans it once more, as long as the piece is not older than 36 hours. After the second time it is left out. The program shows what was refused in the last day, with the reason. Often the page has to be connected again in Buffer.
- A piece is corrected or removed on the site while its post is still waiting: delete the waiting post in Buffer. After a correction the next run plans it again with the new words.
- Josué wants a pause: he turns off the scheduled task, or pauses the page in Buffer.
