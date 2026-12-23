#!/usr/bin/env node
// For whoever writes the posts about Haiti.
//   node tools/haiti.mjs brief            what was written lately, what is due, which photos are free
//   node tools/haiti.mjs check FILE       everything that is wrong with a post
//   node tools/haiti.mjs publish FILE --approved
//                                         after Josué has read this very text and said yes: adds the time of his yes, checks,
//                                         puts it online and waits until the web host has it. The same command sends a correction.
//                                         Texts are signed “Mondovelle”. Only when he asks for his name on a text: add --with-his-name.
import { run } from '../lib/desk.mjs';
await run('haiti', process.argv.slice(2));
