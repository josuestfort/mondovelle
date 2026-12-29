<?php
/**
 * Mondovelle notifications, for Bluehost and any other host with PHP 7.3 or newer.
 *
 * Put this file beside update.php, in the folder that mondovelle.com opens. From then on the site has a bell. Whoever taps
 * it and allows it gets a short notification when a new piece is out, also when the site is closed.
 *
 * Every browser has a mailbox for this at its maker: Google, Mozilla, Microsoft or Apple. This file keeps the list of the
 * mailboxes. After every build GitHub opens push.php?send=1. If the site then has a piece that this file has not told anybody
 * about, each reader gets one message, sealed so that only that reader's browser can open it. With nothing new nothing
 * happens, so it does no harm if somebody else opens that address too.
 *
 * What is new, how many messages a day, and when it stays quiet: the site says so (data/push.json, from "pushRules" in
 * site.config.json). A change there needs no new upload.
 *
 * Everything stays in the folder .htpush, in files that web servers never show: for each reader the mailbox, two keys that
 * its browser made for this site, the choice of subjects, and the day. No names, no email addresses. A scrambled form of the
 * sender's address is kept for a few hours, against floods. Please do not delete the folder: the secret key of the site is
 * in it, and without that key nobody on the list can be reached any more.
 */
namespace Mondovelle;

$dir = __DIR__ . '/.htpush'; // web servers never show files that begin with .ht
$held = null;
$test = getenv('MV_PUSH_TEST') ? json_decode((string) @file_get_contents(getenv('MV_PUSH_TEST')), true) : null; // only the tests set this
const SHELVES = 64, KINDS = ['all', 'haiti', 'breaking'];

ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('X-Content-Type-Options: nosniff');

if (isset($_GET['send'])) say(send());
// whoever builds the site asks whether this file is in place and can work; a reader's browser asks for the public key
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { $why = unfit(); say($why !== '' ? ['on' => false, 'why' => $why] : ['on' => rule('off') !== true, 'key' => b64(own()['pub'])]); }
say(answer());


/* ---- a reader turns the bell on or off ---- */

function answer() {
    global $dir;
    if (!here()) return ['no' => 'page'];
    if (rule('off') === true || unfit() !== '') return ['no' => 'off'];
    if (time() - (int) @filemtime("$dir/.ht-limit.json") > 43200) @unlink("$dir/.ht-limit.json"); // the scrambled addresses
    // one word instead of an open address: some hosts turn away forms that hold an address of another site
    $s = strlen(field('s')) < 6000 ? json_decode((string) unb64(field('s')), true) : null; $do = field('do');
    if (!is_array($s) || !isset($s['e']) || !mailbox($s['e'])) return ['no' => 'box'];
    $id = name($s['e']); $kind = isset($s['c']) && in_array($s['c'], KINDS, true) ? $s['c'] : 'all';
    if ($do === 'off') { if (!lock()) return ['no' => 'disk']; $x = reader($id); if ($x) keep($id, null); return ['ok' => 1]; }
    if ($do === 'see' || $do === 'set') {
        if (!lock()) return ['no' => 'disk']; $x = reader($id); if (!$x) return ['no' => 'gone'];
        if ($do === 'set' && $x[3] !== $kind) { $x[3] = $kind; if (!keep($id, $x)) return ['no' => 'disk']; } return ['ok' => 1, 'c' => $x[3]];
    }
    return $do === 'on' ? join($s, $id, $kind) : ['no' => 'page'];
}

/** A new reader. The first message goes out at once: it shows the reader what to expect, and it shows us that the mailbox is real. */
function join($s, $id, $kind) {
    $p = isset($s['p']) ? (string) unb64($s['p']) : ''; $a = isset($s['a']) ? (string) unb64($s['a']) : '';
    if (strlen($p) !== 65 || $p[0] !== "\x04" || strlen($a) !== 16) return ['no' => 'box'];
    $x = [$s['e'], b64($p), b64($a), $kind, gmdate('Y-m-d', now()), 0]; if (!lock()) return ['no' => 'disk'];
    // a browser sometimes moves its mailbox. The old one was on the list, so the new one takes its place without a word
    $old = isset($s['o']) && is_string($s['o']) && $s['o'] !== $s['e'] ? name($s['o']) : ''; $was = $old !== '' ? reader($old) : null;
    if ($was) { $x[3] = $was[3]; $x[4] = $was[4]; if (!keep($id, $x)) return ['no' => 'disk']; keep($old, null); return ['ok' => 1, 'c' => $x[3]]; }
    if ($had = reader($id)) { $x[4] = $had[4]; return keep($id, $x) ? ['ok' => 1, 'c' => $kind] : ['no' => 'disk']; }
    $o = rule('often'); $o = is_array($o) && count($o) === 2 ? $o : [120, 1500]; if (often('ten:' . who(), $o[0], 600) || often('day:' . who(), $o[1], 43200)) return ['no' => 'often']; // new readers from one address in ten minutes and in half a day: many phones can share one address
    if (count(get(shelf($id))) >= (rule('most') ?: 50000) / SHELVES * 1.5) return ['no' => 'full'];
    unlock(); $r = post([$id => $x], function () use ($kind) { return hello($kind); }, 3600, true)[$id];
    if ($r[0] < 200 || $r[0] > 299) { trouble($x[0], $r); return ['no' => $r[0] >= 400 && $r[0] < 500 && $r[0] !== 429 ? 'box' : 'net']; }
    return lock() && keep($id, $x) ? ['ok' => 1, 'c' => $kind, 'first' => 1] : ['no' => 'disk'];
}
function hello($kind) {
    $n = null; foreach (news() as $x) if (($kind !== 'haiti' || !empty($x['h'])) && (!$n || $x['t'] > $n['t'])) $n = $x;
    return words('Notifications are on', 'This is how a new piece will reach you.' . ($n ? ' The latest one: ' . $n['title'] : ''), $n ? $n['url'] : '/', '', 'hello');
}


/* ---- telling the readers ---- */

/** Looks for something new and tells everybody who wants to know. One call works for about twenty seconds; "more" asks for another one. */
function send() {
    global $dir, $test; $why = unfit(); if ($why !== '') return ['on' => false, 'why' => $why]; if (rule('off') === true) return ['on' => false, 'why' => 'off'];
    ignore_user_abort(true); @set_time_limit(90);
    $one = @fopen("$dir/.ht-sending", 'c'); if (!$one || !flock($one, LOCK_EX | LOCK_NB)) return ['on' => true, 'busy' => true];
    $st = get('state'); $now = now(); $out = ['on' => true];
    if (!isset($st['said'])) { // the first time: what is out already is not news
        $st = ['said' => [], 'last' => 0, 'day' => '', 'n' => 0, 'round' => null]; foreach (news() as $x) $st['said'][$x['id']] = $now;
        return put('state', $st) ? $out + ['readers' => 0, 'first' => true] : ['on' => false, 'why' => 'disk'];
    }
    if (empty($st['round'])) { $st['round'] = compose($st, $wait); if ($wait) $out['waiting'] = $wait; if (!put('state', $st)) return ['on' => false, 'why' => 'disk']; }
    if ($r = $st['round']) {
        $end = microtime(true) + (isset($test['budget']) ? $test['budget'] : 20); $out['title'] = $r['title'];
        for (; $r['at'][0] < SHELVES; $r['at'] = [$r['at'][0] + 1, '']) {
            $shelf = 'r-' . $r['at'][0]; $all = get($shelf); ksort($all, SORT_STRING); $todo = [];
            foreach ($all as $id => $x) if (strcmp((string) $id, $r['at'][1]) > 0 && isset($r['msg'][$x[3]])) $todo[$id] = $x;
            foreach (array_chunk($todo, 50, true) as $part) {
                $res = post($part, function ($x) use ($r) { return $r['msg'][$x[3]]; }, $r['hot'] ? 14400 : 43200, $r['hot']); $change = [];
                foreach ($res as $id => $c) {
                    if ($c[0] >= 200 && $c[0] < 300) { $r['sent']++; if ($part[$id][5]) $change[$id] = 0; }
                    elseif ($c[0] === 404 || $c[0] === 410) { $r['gone']++; $change[$id] = null; } // the reader has taken the permission back
                    else { $r['bad']++; trouble($part[$id][0], $c); if ($c[0] >= 400 && $c[0] < 500 && $c[0] !== 429) $change[$id] = $part[$id][5] + 1; }
                }
                if ($change && lock()) { $l = get($shelf); foreach ($change as $id => $n) if (isset($l[$id])) { if ($n === null || $n >= 5) unset($l[$id]); else $l[$id][5] = $n; } put($shelf, $l); unlock(); }
                $r['at'][1] = (string) array_key_last($part); $st['round'] = $r; put('state', $st);
                if (microtime(true) > $end) return $out + ['sent' => $r['sent'], 'more' => true];
            }
        }
        $st['round'] = null; put('state', $st); $out += ['sent' => $r['sent'], 'gone' => $r['gone'], 'failed' => $r['bad']];
    }
    $n = 0; for ($i = 0; $i < SHELVES; $i++) $n += count(get('r-' . $i)); $out['readers'] = $n;
    $t = get('trouble'); if ($t && $now - $t['t'] < 86400) $out['trouble'] = $t['say']; return $out;
}

/** What is new becomes one message for each choice of subjects. Several pieces at once are one message, and at night only breaking news goes out; the rest waits until the morning. */
function compose(&$st, &$wait) {
    $now = now(); $l = news(); $age = (rule('age') ?: 36) * 3600; $fresh = []; $wait = 0;
    foreach ($st['said'] as $id => $t) if ($now - $t > 1209600) unset($st['said'][$id]);
    foreach ($l as $x) { if (isset($st['said'][$x['id']])) $st['said'][$x['id']] = $now; elseif ($now - $x['t'] > $age) $st['said'][$x['id']] = $now; else $fresh[] = $x; }
    if (!$fresh) return null;
    $here = new \DateTime('@' . $now); try { $here->setTimezone(new \DateTimeZone(rule('zone') ?: 'America/New_York')); } catch (\Exception $e) { /* then by Greenwich */ }
    if ($st['day'] !== $here->format('Y-m-d')) { $st['day'] = $here->format('Y-m-d'); $st['n'] = 0; }
    $h = (int) $here->format('G'); $q = rule('quiet'); $q = is_array($q) && count($q) === 2 ? $q : [22, 7]; $night = $q[0] > $q[1] ? $h >= $q[0] || $h < $q[1] : $h >= $q[0] && $h < $q[1];
    $hot = array_values(array_filter($fresh, function ($x) use ($now) { return hot($x, $now); }));
    if ($night || $now - $st['last'] < (rule('gap') ?: 60) * 60 || $st['n'] >= (rule('day') ?: 4)) { $wait = count($fresh) - count($hot); $fresh = $hot; if (!$fresh) return null; }
    foreach ($fresh as $x) $st['said'][$x['id']] = $now;
    if (count($fresh) > count($hot)) { $st['last'] = $now; $st['n']++; }
    usort($fresh, function ($a, $b) use ($now) { return hot($b, $now) - hot($a, $now); }); // the order of the site otherwise
    $msg = []; foreach (KINDS as $k) { $of = array_values(array_filter($fresh, function ($x) use ($k, $now) { return $k === 'all' || ($k === 'haiti' ? !empty($x['h']) : hot($x, $now)); })); if ($of) $msg[$k] = piece($of, $now); }
    return ['title' => $fresh[0]['title'], 'hot' => (bool) $hot, 'msg' => $msg, 'at' => [0, ''], 'sent' => 0, 'gone' => 0, 'bad' => 0];
}
function hot($x, $now) { return !empty($x['b']) && $x['b'] > $now ? 1 : 0; }
function piece($of, $now) {
    $a = $of[0]; $n = count($of) - 1; $two = $n ? 'Also new: “' . $of[1]['title'] . '”' . ($n > 1 ? ' and ' . ($n - 1) . ' more' : '') . '.' : $a['text'];
    return words((hot($a, $now) ? 'Breaking: ' : '') . $a['title'], $two, $a['url'], isset($a['pic']) ? $a['pic'] : '', hot($a, $now) ? 'breaking' : 'new');
}
/** A message in the form that Safari shows by itself; in the other browsers sw.js shows it. A newer message takes the place of the one before, so that they never pile up. */
function words($title, $text, $url, $pic, $tag) {
    $s = rtrim(rule('site') ?: 'https://mondovelle.com', '/'); $n = ['title' => $title, 'body' => $text, 'navigate' => $s . $url . '?utm_source=notification', 'lang' => 'en', 'tag' => $tag, 'icon' => "$s/assets/icon-192.png"]; if ($pic !== '') $n['image'] = $s . $pic;
    return json_encode(['web_push' => 8030, 'notification' => $n], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}


/* ---- the post: sealed as RFC 8291 says, signed as RFC 8292 says ---- */

/** Sends to all of them side by side. Gives [answer code, first words of the answer] for each. $say($x) is the text for one reader. */
function post($list, $say, $secs, $soon) {
    global $test; $m = curl_multi_init(); if (defined('CURLPIPE_MULTIPLEX')) curl_multi_setopt($m, CURLMOPT_PIPELINING, CURLPIPE_MULTIPLEX); $open = []; $out = [];
    foreach ($list as $id => $x) {
        $body = seal($say($x), (string) unb64($x[1]), (string) unb64($x[2])); if ($body === null) { $out[$id] = [400, 'keys']; continue; } $c = curl_init($x[0]);
        curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_TIMEOUT => 12, CURLOPT_USERAGENT => 'Mondovelle',
            CURLOPT_HTTPHEADER => ['TTL: ' . $secs, 'Urgency: ' . ($soon ? 'high' : 'normal'), 'Content-Encoding: aes128gcm', 'Content-Type: application/octet-stream', 'Authorization: ' . ticket($x[0]), 'Expect:']]);
        if (defined('CURL_HTTP_VERSION_2TLS')) curl_setopt($c, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_2TLS); if (!$test) curl_setopt($c, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS);
        curl_multi_add_handle($m, $c); $open[$id] = $c;
    }
    do { $s = curl_multi_exec($m, $busy); if ($busy && curl_multi_select($m, 1.0) === -1) usleep(20000); } while ($busy && $s === CURLM_OK);
    foreach ($open as $id => $c) { $out[$id] = [(int) curl_getinfo($c, CURLINFO_HTTP_CODE), substr((string) curl_multi_getcontent($c), 0, 160) ?: curl_error($c)]; curl_multi_remove_handle($m, $c); }
    return $out;
}

/** Seals a text for one browser: only it has the other half of the key $p. $own and $salt are new for every message; the test gives them. */
function seal($text, $p, $a, $own = null, $salt = null) {
    $own = $own ?: pair(); $as = $own ? point($own) : null; $ua = openssl_pkey_get_public(pem($p)); if (!$as || !$ua || strlen($a) !== 16) return null;
    $both = openssl_pkey_derive($ua, $own, 32); if (!$both) return null; $salt = $salt ?: random_bytes(16);
    $k = hash_hkdf('sha256', $both, 32, "WebPush: info\0" . $p . $as, $a); $tag = '';
    $c = openssl_encrypt($text . "\x02", 'aes-128-gcm', hash_hkdf('sha256', $k, 16, "Content-Encoding: aes128gcm\0", $salt), OPENSSL_RAW_DATA, hash_hkdf('sha256', $k, 12, "Content-Encoding: nonce\0", $salt), $tag);
    return $c === false ? null : $salt . pack('N', 4096) . chr(65) . $as . $c . $tag;
}
/** Says to the push service who is writing. One is good for all readers of the same service. */
function ticket($e) {
    static $t = []; $u = parse_url($e); $to = $u['scheme'] . '://' . $u['host'] . (isset($u['port']) ? ':' . $u['port'] : ''); if (isset($t[$to])) return $t[$to];
    $h = b64('{"typ":"JWT","alg":"ES256"}') . '.' . b64(json_encode(['aud' => $to, 'exp' => time() + 43200, 'sub' => rtrim(rule('site') ?: 'https://mondovelle.com', '/') . '/contact/'], JSON_UNESCAPED_SLASHES));
    $der = ''; if (!openssl_sign($h, $der, own()['key'], OPENSSL_ALGO_SHA256)) return '';
    $at = 2; $sig = ''; for ($i = 0; $i < 2; $i++) { $n = ord($der[$at + 1]); $sig .= str_pad(ltrim(substr($der, $at + 2, $n), "\0"), 32, "\0", STR_PAD_LEFT); $at += 2 + $n; }
    return $t[$to] = 'vapid t=' . $h . '.' . b64($sig) . ', k=' . b64(own()['pub']);
}
/** The key pair of this site. It is made here, once, and its secret half never leaves this folder. Only between lock() and unlock() the first time. */
function own() {
    global $dir; static $k = null; if ($k) return $k; $f = "$dir/.ht-key.pem"; $pem = (string) @file_get_contents($f);
    if ($pem === '') { $n = pair(); if (!$n || !openssl_pkey_export($n, $pem) || @file_put_contents($f, $pem) !== strlen($pem)) { @unlink($f); return null; } @chmod($f, 0600); }
    $p = openssl_pkey_get_private($pem); $pub = $p ? point($p) : null; return $pub ? $k = ['key' => $p, 'pub' => $pub] : null;
}
function pair() { return openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]); }
function point($key) { $d = openssl_pkey_get_details($key); return isset($d['ec']['x'], $d['ec']['y']) ? "\x04" . str_pad($d['ec']['x'], 32, "\0", STR_PAD_LEFT) . str_pad($d['ec']['y'], 32, "\0", STR_PAD_LEFT) : null; }
function pem($raw) { return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode(hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $raw), 64, "\n") . "-----END PUBLIC KEY-----\n"; }

/** Only the mailboxes of the browser makers: this file must never knock at any other address that somebody sends in. */
function mailbox($e) {
    global $test; if (!is_string($e) || strlen($e) > 1500) return false; if ($test && isset($test['box']) && strpos($e, $test['box']) === 0) return true;
    return preg_match('~^https://([a-z0-9.-]+)(:443)?/[\x21-\x7e]+$~D', $e, $m) && preg_match('~(^|\.)(googleapis\.com|google\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$~D', $m[1]);
}


/* ---- what the site says ---- */

function rule($name) { static $j = null; if ($j === null) { $j = json_decode((string) @file_get_contents(__DIR__ . '/data/push.json'), true); if (!is_array($j)) $j = []; } return isset($j[$name]) ? $j[$name] : null; }
/** The pieces of the last two days: id, t (when), b (breaking news until), h (about Haiti), title, text, url, pic. */
function news() { $l = rule('news'); return is_array($l) ? array_values(array_filter($l, function ($x) { return isset($x['id'], $x['t'], $x['title'], $x['url']); })) : []; }

/** Why it cannot work on this host; an empty word if it can. */
function unfit() {
    global $dir; if (!function_exists('openssl_pkey_derive') || !function_exists('hash_hkdf')) return 'PHP 7.3 or newer with openssl is needed'; if (!function_exists('curl_multi_init')) return 'curl is needed';
    if (!lock() || !is_writable($dir)) return 'this folder cannot be written'; $ok = own(); unlock(); return $ok ? '' : 'openssl could not make a key';
}
function now() { global $test; return isset($test['now']) ? (int) $test['now'] : time(); }

/** A person's browser on a page of this very site, and not another website or a program. */
function here() {
    $who = isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
    $from = isset($_SERVER['HTTP_ORIGIN']) ? parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST) : '';
    $host = preg_replace('~:\d+$~', '', isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '');
    return $who !== '' && $from && strcasecmp($from, $host) === 0 && !preg_match('~(?<!cu)bot\b|crawl|spider|headless|scrap|python|curl|wget|java/|go-http~i', $who);
}
/** A scrambled form of the sender's address. Of the long new kind it takes the half that stands for one household. */
function who() {
    $k = get('salt'); if (empty($k['k'])) { $k = ['k' => bin2hex(random_bytes(32))]; put('salt', $k); }
    $a = @inet_pton(isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '');
    return substr(hash_hmac('sha256', bin2hex(strlen((string) $a) === 16 ? substr($a, 0, 8) : (string) $a), $k['k']), 0, 20);
}
/** True if this has happened too often of late. If not, it is counted. Only between lock() and unlock(). */
function often($what, $most, $secs) {
    $now = now(); $all = [];
    foreach (get('limit') as $k => $times) if (is_array($times) && ($times = array_values(array_filter($times, function ($t) use ($now) { return $now - $t < 43200; })))) $all[$k] = $times;
    $n = 0; if (isset($all[$what])) foreach ($all[$what] as $t) if ($now - $t < $secs) $n++;
    if ($n >= $most) return true;
    $all[$what][] = $now; put('limit', $all); return false;
}
/** The last thing that went wrong with a push service, without the mailbox: it stands in the report of the next build. */
function trouble($e, $r) { put('trouble', ['t' => now(), 'say' => $r[0] . ' ' . parse_url($e, PHP_URL_HOST) . ' ' . trim(preg_replace('~\s+~', ' ', strip_tags($r[1])))]); }


/* ---- the files ---- */

/** The list stands on 64 shelves, so that a change never has to write all of it. */
function name($e) { return substr(hash('sha256', $e), 0, 24); }
function shelf($id) { return 'r-' . (hexdec(substr($id, 0, 2)) % SHELVES); }
/** [mailbox, key, key, subjects, day, how often in a row it was turned down], or null. */
function reader($id) { $l = get(shelf($id)); return isset($l[$id]) ? $l[$id] : null; }
/** Writes one reader, or takes one off the list. Only between lock() and unlock(). */
function keep($id, $x) { $l = get(shelf($id)); if ($x === null) unset($l[$id]); else $l[$id] = $x; return put(shelf($id), $l); }
function get($name) { global $dir; $j = json_decode((string) @file_get_contents("$dir/.ht-$name.json"), true); return is_array($j) ? $j : []; }
/** In one go: a reader gets the old file or the new one, never half of it. */
function put($name, $data) {
    global $dir; $t = json_encode($data, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE); $tmp = "$dir/.ht-" . bin2hex(random_bytes(6)) . '.tmp';
    if ($t !== false && @file_put_contents($tmp, $t) === strlen($t) && @rename($tmp, "$dir/.ht-$name.json")) return true;
    @unlink($tmp); return false;
}
/** One writer at a time. */
function lock() {
    global $dir, $held; if ($held) return true;
    if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) return false;
    if (!is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    $held = @fopen("$dir/.ht-lock", 'c'); return $held && flock($held, LOCK_EX);
}
function unlock() { global $held; if ($held) { flock($held, LOCK_UN); fclose($held); $held = null; } }
function b64($s) { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function unb64($s) { return is_string($s) ? base64_decode(strtr($s, '-_', '+/'), true) : false; }
function field($name) { return isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : ''; }
function say($x) { echo json_encode($x, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; }
