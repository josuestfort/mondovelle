# Our pieces on the Facebook page "Mondovelle"

On December 29, 2026 Josué asked that every new piece of Mondovelle appears on the Facebook page by itself. Buffer publishes there. A scheduled task looks twice a day, at 8:42 in the morning and in the evening (New York time), what is new.

## What goes there

- Only pieces that are online on mondovelle.com: news, articles and explainers. Josué has read and approved each of them before. Nothing else, no text of its own, no comment, no answer to a comment.
- Only the page **Mondovelle**. Buffer also knows other pages of Josué. They have nothing to do with this and are never touched.
- The words are the description of the piece, exactly as he approved it, the address, and two to four hashtags. Title and photo come from the page itself, as a card below the text. Not one other word is added or changed.

## Hashtags

Josué asked for them on December 29, 2026: "can you add hashtags so it may be discovered on its own". They stand in the line `hashtags` at the top of every new piece, and whoever writes the piece chooses them (part 3 of the rules in `content/news` and `content/haiti`). A piece without that line gets its subject, such as #Haiti #Culture.

Never more than four, and only words that fit the piece. Facebook itself [advises](https://creators.facebook.com/blog/cracking-down-on-spammy-content) five at the most, and shows posts with a flood of hashtags, or with unfitting ones, to fewer people.

## When

`node tools/facebook.mjs FILE` decides it. FILE is Buffer's list of the posts on the page, saved to a file. The program

- leaves out what is on the page or waiting in Buffer already, and what is older than 36 hours,
- puts breaking news first, then Haiti, then articles, then the news of the day,
- leaves 60 to 110 minutes between two posts, between 7:30 AM and 8 PM. The hours after that belong to the post about Haiti, which is usually approved in the evening,
- plans no more than the ten posts that a free Buffer account keeps waiting.

If it says `NOTHING TO POST`, there is nothing to do. Without Buffer's list, or with an empty one, nothing is planned, because then nobody knows what is on the page already.

## If something is wrong

- Facebook refuses a post: the next run plans it once more, as long as the piece is not older than 36 hours. After the second time it is left out. The program shows what was refused in the last day, with the reason. Often the page has to be connected again in Buffer.
- A piece is corrected or removed on the site while its post is still waiting: delete the waiting post in Buffer. After a correction the next run plans it again with the new words.
- Josué wants a pause: he turns off the scheduled task, or pauses the page in Buffer.
