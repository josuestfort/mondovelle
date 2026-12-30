#!/usr/bin/env node
// For whoever writes the news of the day, one piece for every section and five more from around the world (content/news/RULES.md).
//   node tools/news.mjs brief             the time, the sections that have no piece yet, the regions that have waited longest, what was written lately, free photos,
//                                         and the events and headlines of the latest edition as a start
//   node tools/news.mjs check FILE...     everything that is wrong with the pieces
//   node tools/news.mjs publish FILE... --approved
//                                         after Josué has read these very texts and said yes: adds the time of his yes, checks,
//                                         puts them online together and waits until the web host has them
//                                         Texts are signed “Mondovelle”. Only when he asks for his name on a text: add --with-his-name.
import { run } from '../lib/desk.mjs';
await run('news', process.argv.slice(2));
