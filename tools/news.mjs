#!/usr/bin/env node
// For whoever writes the news of the day, one piece for every section (content/news/RULES.md).
//   node tools/news.mjs brief             the time, the sections that have no piece yet, what was written lately, free photos,
//                                         and the events and headlines of the latest edition as a start
//   node tools/news.mjs check FILE...     everything that is wrong with the pieces
//   node tools/news.mjs publish FILE... --approved
//                                         after Josué has read these very texts and said yes: adds his name and the time, checks,
//                                         puts them online together and waits until the web host has them
import { run } from '../lib/desk.mjs';
await run('news', process.argv.slice(2));
