// The weather panel of the Haiti page and of the World page. The forecast stands in the page itself, so it opens at once, also on a slow phone;
// src/js/m/weather.js then sets the present hour, the reader's units and the city that he or she chooses.
import { esc } from '../html.mjs'; import { LISTS, view, picks, days, deg, say } from '../../src/js/lib/forecast.js';
const HEAD = { haiti: ['Weather in Haiti', 'Seven days for the capitals of the ten departments and for Saint-Marc. For storm warnings, follow Haiti’s weather service (UHM) and the <a href="https://www.nhc.noaa.gov/" target="_blank" rel="noopener">US National Hurricane Center</a>.'], world: ['Weather around the world', 'Seven days for major cities. For storm warnings, follow the weather service of your country.'] };
const img = S => n => S.file(`assets/3d/i-${n}.webp`), TOWN = '<label class="fl wxs"><span class="vh">Another city</span><select data-f="more"><option value="">Another city</option></select></label>';
export function panel(S, of) {
  const w = S.ed.weather?.[of]; if (!w) return ''; const now = S.ed.now, list = LISTS[of], c = list[0], [h, p] = HEAD[of];
  return `<section class="wx app" id="weather" data-mount="weather" data-props="${esc(JSON.stringify({ of }))}" aria-label="${h}"><div class="wxh"><h2>${h}</h2><div class="tabs wxu" role="group" aria-label="Units"><button type="button" data-u="0" aria-pressed="true" aria-label="Celsius">°C</button><button type="button" data-u="1" aria-pressed="false" aria-label="Fahrenheit">°F</button></div></div><div class="wxp" role="group" aria-label="City" data-f="picks">${picks(list, w.cities, c.id, { now })}</div><div data-f="view">${view(c, w.cities[c.id], { now, img: img(S) })}</div><p class="vh" role="status" data-f="said"></p>${of === 'world' ? TOWN : ''}<p class="fine">${p} Forecast: <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener license">CC BY 4.0</a>.</p></section>`;
}
/** One line near the top of the page that leads to the panel. */
export function line(S, of) {
  const w = S.ed.weather?.[of]; if (!w) return ''; const c = LISTS[of][0], [, lo, hi, k] = days(w.cities[c.id], c.tz, S.ed.now)[0];
  return `<p class="rate"><span data-wx="name">Weather in ${esc(c.name)}</span><a href="#weather" data-wx="line">${deg(hi)} / ${deg(lo)}C, ${say(k)}</a></p>`;
}
