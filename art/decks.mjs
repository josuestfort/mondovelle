import { deal } from '../src/js/lib/solitaire.js'; const [a,b]=process.argv.slice(2).map(Number); for(let s=a;s<b;s++){ const g=deal(s,3); console.log(s,g.t.flat().join(' '),g.s.join(' ')); }
