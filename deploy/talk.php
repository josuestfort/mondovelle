<?php
/**
 * Mondovelle comments, for Bluehost and any other host with PHP.
 *
 * Put this file beside update.php, in the folder that mondovelle.com opens. From then on readers can write under the
 * articles. If you want to remove comments yourself, open https://mondovelle.com/talk.php within one hour after the
 * upload and choose a password.
 *
 * Whether comments appear at once or wait for you, how many one reader may send, and which words are refused: the site
 * says so ("commentRules" in site.config.json). A change there needs no new upload.
 *
 * Everything stays in the folder .htcomments, in files that web servers never show. Of each comment that is the name,
 * the text and the time. A scrambled form of the sender's address is kept for a few hours, against floods of messages.
 */
namespace Mondovelle;

$SITE = 'https://mondovelle.com';
$WAIT = 3600; // so many seconds after the upload, the first password can be chosen: only you know that the file is new
$dir = __DIR__ . '/.htcomments'; // web servers never show files that begin with .ht

ini_set('display_errors', '0');
date_default_timezone_set('America/New_York');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('X-Content-Type-Options: nosniff');

// the first version of this file had another name: it goes by itself, and nothing else with that name does
$old = __DIR__ . '/comments.php'; if (is_file($old) && strpos((string) @file_get_contents($old, false, null, 0, 200), ' * Mondovelle comments, for Bluehost') !== false) @unlink($old);

$held = null; $owner = get('owner');
if ($_SERVER['REQUEST_METHOD'] === 'POST' && field('do') === '') say(answer());
desk();


/* ================================================================ */
/* what the pages of the site ask                                    */

/** The numbers beside the bubbles, the comments under one article, and a new comment. */
function answer() {
    global $owner, $dir;
    if (!free() && empty($owner['pass']) || !ready()) return ['open' => false]; // nobody could publish anything yet
    sweep();
    if (time() - (int) @filemtime("$dir/.ht-limit.json") > 43200) @unlink("$dir/.ht-limit.json"); // the scrambled addresses
    $known = known();
    if (field('say') !== '') return write($known);
    $all = get('count'); $c = [];
    foreach (array_slice(explode(',', field('ids')), 0, 400) as $id) if (isset($known[$id]) && !empty($all[$id])) $c[$id] = (int) $all[$id];
    $out = ['open' => true, 'free' => free(), 'c' => (object) $c]; $of = field('of');
    if (isset($known[$of])) {
        $out['l'] = array_slice(get("on-$of"), 0, 300);
        $out['k'] = time() . '.' . seal(time() . '|' . $of);
        // which of the comments that this browser sent are still waiting? Their names are long and random, so nobody can guess one.
        if (field('mine') !== '') { $mine = explode(',', field('mine')); $out['w'] = []; foreach (get('wait') as $x) if (in_array($x['i'], $mine, true)) $out['w'][] = $x['i']; }
    }
    return $out;
}

/** Takes a new comment. It appears at once or waits for the owner. The answer "no" carries a word that the page turns into a sentence. */
function write($known) {
    global $owner; $free = free(); $most = rule('most'); $most = is_array($most) && count($most) === 3 ? array_map('intval', array_values($most)) : [5, 20, 100];
    $of = field('say'); if (!isset($known[$of]) || !here()) return ['no' => 'page'];
    if (field('subject') !== '') return ['no' => 'robot']; // people do not see this field, programs fill it in
    list($t, $sign) = explode('.', field('k') . '.'); $age = time() - (int) $t;
    if (!hash_equals(seal("$t|$of"), $sign) || $age > 86400) return ['no' => 'old'];
    if ($age < 3) return ['no' => 'fast'];
    if (strlen(field('text')) > 16000 || strlen(field('name')) > 1000) return ['no' => 'long'];
    $name = plain(field('name'), false); $text = plain(field('text'), true);
    if (size($name) < 2 || size($name) > 40 || !preg_match('~\pL~u', $name)) return ['no' => 'name'];
    if (size($text) < 2 || !preg_match('~[\pL\pN\p{So}]~u', $text)) return ['no' => 'empty'];
    if (size($text) > 2000) return ['no' => 'long'];
    if (preg_match('~https?:|www\.|<a\s|\[/?url|[^\s@]+@[^\s@]+\.\pL|\b[a-z0-9-]{2,}\.(?:com|net|org|info|biz|xyz|io|ru|cn|su|tk|ml|gl|ly|ht)\b|\b[a-z0-9-]{2,}\.[a-z]{2,8}/\w|(?:\+|\b00)\d[\d ().-]{7,}\d|\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b|\b\d{10,}\b~iu', "$name\n$text")) return ['no' => 'links'];
    if (taken($name, $text) || crude("$name\n$text")) return ['no' => 'words'];

    if (!lock()) return ['no' => 'disk'];
    $wait = get('wait'); $on = get("on-$of"); if ($free ? count($on) >= 3000 : count($wait) >= 500) return ['no' => 'full'];
    foreach (array_merge($wait, $on) as $x) if ($x['x'] === $text && (!isset($x['of']) || $x['of'] === $of)) return ['no' => 'twice'];
    if ($free && size($text) > 30 && often('same:' . substr(seal('same|' . flat($text)), 0, 20), 1, 43200)) return ['no' => 'twice']; // one advertisement under many articles
    if (often('say:' . who(), $most[0], 600) || often('day:' . who(), $most[1], 43200)) return ['no' => 'often'];
    if ($free && often('all', $most[2], 3600)) return ['no' => 'full'];
    $new = ['i' => bin2hex(random_bytes(10)), 'n' => $name, 'x' => $text, 't' => time()];
    if ($free) { array_unshift($on, $new); if (!keep($of, $on)) return ['no' => 'disk']; } else { $wait[] = $new + ['of' => $of]; if (!put('wait', $wait)) return ['no' => 'disk']; }
    $owner = get('owner'); $tell = !empty($owner['mail']) && empty($owner['told']); if ($tell) { $owner['told'] = time(); put('owner', $owner); }
    unlock();
    $end = "\n\nOpen your comments:\n{address}\n\nYou get one message, however many comments come in, until you have opened that page again.";
    if ($tell) $free ? letter('A new comment on Mondovelle', 'A reader has written a comment, and it is on the site.' . $end) : letter('A comment is waiting on Mondovelle', 'A reader has written a comment. It appears on the site only if you publish it.' . $end);
    return ['ok' => $new['i'], 'n' => $name, 'x' => $text, 't' => $new['t'], 'on' => $free];
}

/** Plain text: no hidden characters, no towers of accents, no long runs of empty lines. */
function plain($s, $lines) {
    if (!preg_match('~~u', $s)) return ''; // not a text
    $s = str_replace(["\r\n", "\r"], "\n", $s);
    $s = preg_replace('~[\x{00}-\x{08}\x{0B}-\x{1F}\x{7F}-\x{9F}\x{AD}\x{200B}\x{200E}\x{200F}\x{2028}-\x{202E}\x{2060}-\x{206F}\x{FEFF}\x{FFF9}-\x{FFFB}\x{E0000}-\x{E007F}]~u', '', $s);
    $s = preg_replace('~(\pM{4})\pM+~u', '$1', $s);
    $s = $lines ? preg_replace(['~[^\S\n]+~u', '~ ?\n ?~', '~\n{3,}~'], [' ', "\n", "\n\n"], $s) : preg_replace('~\s+~u', ' ', $s);
    return trim((string) $s);
}
/** Small letters without accents. */
function flat($s) {
    $s = (string) preg_replace('~\pM+~u', '', function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s));
    return (string) preg_replace(['~[àáâãäå]~u', '~ç~u', '~[èéêë]~u', '~[ìíîï]~u', '~ñ~u', '~[òóôõö]~u', '~[ùúûü]~u', '~[ýÿ]~u'], ['a', 'c', 'e', 'i', 'n', 'o', 'u', 'y'], $s);
}
function size($s) { return (int) preg_match_all('~.~su', $s); }

/** What the site says: the articles that take comments and, under "-", the rules. */
function site() { static $j = null; if ($j === null) { $j = json_decode((string) @file_get_contents(__DIR__ . '/data/talk.json'), true); if (!is_array($j)) $j = []; } return $j; }
function rule($name) { $j = site(); return isset($j['-'][$name]) ? $j['-'][$name] : null; }
/** Do comments appear at once? If the site does not say so, they wait for the owner. */
function free() { return rule('free') === true; }

/** Crude insults, as whole words. The list comes with the rules, written so that nobody has to read it by accident. */
function crude($s) {
    $list = rule('words'); if (!is_string($list) || $list === '') return false; $bad = array_flip(explode(',', (string) base64_decode($list)));
    foreach (preg_split('~[^\pL\pN]+~u', flat($s)) as $w) if ($w !== '' && isset($bad[$w])) return true;
    return false;
}

/** The fingerprint of a comment: its letters and numbers. With it, the site can name a comment that has to go without repeating a word of it. */
function mark($name, $text) { return substr(hash('sha256', (string) preg_replace('~[^\pL\pN]+~u', '', $name . $text)), 0, 16); }
function marks() { $l = rule('hide'); return is_array($l) ? array_values(array_filter($l, 'is_string')) : []; }
function taken($name, $text) { $l = marks(); return $l && in_array(mark($name, $text), $l, true); }
/** Takes away the comments that the site names, once for each new name on that list. */
function sweep() {
    global $dir; $l = marks(); if (!$l || !($new = array_diff($l, get('swept'))) || !lock()) return;
    $stays = function ($x) use ($new) { return !in_array(mark($x['n'], $x['x']), $new, true); };
    foreach ((array) glob("$dir/.ht-on-*.json") as $f) { $of = substr(basename((string) $f, '.json'), 7); if (!valid($of)) continue; $a = get("on-$of"); $b = array_values(array_filter($a, $stays)); if (count($b) < count($a)) keep($of, $b); }
    $a = get('wait'); $b = array_values(array_filter($a, $stays)); if (count($b) < count($a)) put('wait', $b);
    put('swept', $l); unlock();
}

/** The secret that signs the tickets. It is made when the first reader comes, or with the first password. */
function ready() {
    global $owner; if (!empty($owner['key'])) return true; if (!lock()) return false; $owner = get('owner'); $ok = true;
    if (empty($owner['key'])) { $owner['key'] = bin2hex(random_bytes(32)); $ok = put('owner', $owner); } unlock(); return $ok;
}

/** The articles that readers can comment on. The builder lists them with title and address, so nobody can invent one. */
function known() {
    $out = []; foreach (site() as $id => $x) if (valid($id) && is_array($x) && isset($x[0], $x[1]) && is_string($x[0]) && is_string($x[1])) $out[$id] = $x;
    return $out;
}
function valid($id) { return (bool) preg_match('~^[a-z0-9]{1,24}$~D', (string) $id); }

/** A person's browser on a page of this very site, and not another website or a program. */
function here() {
    $who = isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
    $from = isset($_SERVER['HTTP_ORIGIN']) ? parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST) : '';
    return $who !== '' && $from && strcasecmp($from, host()) === 0 && !preg_match('~(?<!cu)bot\b|crawl|spider|headless|scrap|python|curl|wget|java/|go-http~i', $who);
}
function host() { return preg_replace('~:\d+$~', '', isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : ''); }

/** A scrambled form of the sender's address. Of the long new kind it takes the half that stands for one household. */
function who() { $a = @inet_pton(isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : ''); return substr(seal('who|' . bin2hex(strlen((string) $a) === 16 ? substr($a, 0, 8) : (string) $a)), 0, 20); }

/** True if this has happened too often of late. If not, it is counted. Only between lock() and unlock(). */
function often($what, $most, $secs) {
    $now = time(); $all = [];
    foreach (get('limit') as $k => $times) if (is_array($times) && ($times = array_values(array_filter($times, function ($t) use ($now) { return $now - $t < 43200; })))) $all[$k] = $times;
    $n = 0; if (isset($all[$what])) foreach ($all[$what] as $t) if ($now - $t < $secs) $n++;
    if ($n >= $most) return true;
    $all[$what][] = $now; put('limit', $all); return false;
}

/* ---- the files ---- */

function get($name) { global $dir; $j = json_decode((string) @file_get_contents("$dir/.ht-$name.json"), true); return is_array($j) ? $j : []; }

/** In one go: a reader gets the old file or the new one, never half of it, and a full disk loses nothing. */
function put($name, $data) {
    global $dir; $t = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); $tmp = "$dir/.ht-" . bin2hex(random_bytes(6)) . '.tmp';
    if ($t !== false && @file_put_contents($tmp, $t) === strlen($t) && @rename($tmp, "$dir/.ht-$name.json")) return true;
    @unlink($tmp); return false;
}

/** One writer at a time, so that two readers who send at the same moment both get through. */
function lock() {
    global $dir, $held;
    if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) return false;
    if (!is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    $held = @fopen("$dir/.ht-lock", 'c'); return $held && flock($held, LOCK_EX);
}
function unlock() { global $held; if ($held) { flock($held, LOCK_UN); fclose($held); } $held = null; }

function field($name) { return isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : ''; }
function seal($x) { global $owner; return hash_hmac('sha256', $x, isset($owner['key']) ? $owner['key'] : ''); }
function say($x) { header('Content-Type: application/json'); echo json_encode($x, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG); exit; }
function h($s) { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

/** A message to the owner. It never carries a word of what a reader wrote. */
function letter($title, $text) {
    global $owner, $SITE; if (empty($owner['mail']) || !function_exists('mail')) return false;
    $at = preg_replace('~^www\.~', '', (string) parse_url($SITE, PHP_URL_HOST));
    return @mail($owner['mail'], $title, str_replace('{address}', "$SITE/talk.php", $text) . "\n", "From: Mondovelle <comments@$at>\r\nContent-Type: text/plain; charset=utf-8\r\nAuto-Submitted: auto-generated");
}


/* ================================================================ */
/* the owner's page                                                  */

function desk() {
    global $owner, $SITE, $WAIT;
    $local = in_array(host(), ['localhost', '127.0.0.1'], true); $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    // one address, and never without encryption. The mark ?s ends the way here even if the host hides from PHP that the line is encrypted.
    $safe = !isset($_GET['s']) ? on('HTTPS', 'on') || on('HTTPS', '1') || on('SERVER_PORT', '443') || on('REQUEST_SCHEME', 'https') || on('HTTP_X_FORWARDED_PROTO', 'https') : true;
    if (!$local && (!$safe || strcasecmp(host(), (string) parse_url($SITE, PHP_URL_HOST)))) { header("Location: $SITE/talk.php?s", true, 302); exit; }
    header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-" . base64_encode(hash('sha256', script(), true)) . "'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    header('X-Frame-Options: DENY');

    $me = signed(); $set = !empty($owner['pass']); $new = time() - (int) @filectime(__FILE__) < $WAIT;
    if ($post) {
        $do = field('do'); $say = 'page';
        if (!here()) $say = 'page';
        elseif ($do === 'set') $say = $set ? 'set' : ($new ? first() : 'late');
        elseif ($do === 'in') $say = $set ? enter() : 'page';
        elseif ($me !== '' && hash_equals(seal("form|$me"), field('t'))) $say = act($do, $me);
        header('Location: talk.php?' . ($local ? '' : 's&') . 'm=' . $say, true, 303); exit;
    }
    $m = isset($_GET['m']) && is_string($_GET['m']) ? $_GET['m'] : '';
    if (!$set) return page(free() ? 'Comments are open' : 'Choose a password', $m, (free() ? '<p>Readers can write, and nobody has to approve anything. With a password you can remove comments on this page.</p>' : '') . ($new ? form_first() : '<p>Only you may choose the password, so this page takes the first one only within an hour after the file arrived. That hour is over.</p><p>Upload <b>talk.php</b> once more in the File Manager, let it replace the old file, and open this page again.</p>'));
    if ($me === '') return page('Comments on Mondovelle', $m, '<p>This page belongs to the publisher.</p><form method="post"><input type="hidden" name="do" value="in"><label for="p">Password</label><input id="p" name="pass" type="password" autocomplete="current-password" required autofocus><div class="b"><button>Open</button></div></form>');
    if (!empty($owner['told']) && lock()) { $owner = get('owner'); $owner['told'] = 0; put('owner', $owner); unlock(); } // the next comment may bring a message again
    listing($m, $me);
}
function on($k, $v) { return isset($_SERVER[$k]) && strcasecmp(trim(explode(',', (string) $_SERVER[$k])[0]), $v) === 0; }

/** Is this the owner's browser? It keeps a long random word for half a year, and the server keeps a fingerprint of that word. */
function signed() {
    global $owner; $t = isset($_COOKIE['mv_in']) && is_string($_COOKIE['mv_in']) ? $_COOKIE['mv_in'] : '';
    if (empty($owner['pass']) || !preg_match('~^[a-f0-9]{64}$~D', $t)) return '';
    $k = hash('sha256', $t); return isset($owner['in'][$k]) && $owner['in'][$k] > time() ? $t : '';
}
function cookie($v, $secs) { header("Set-Cookie: mv_in=$v; Path=/talk.php; Max-Age=$secs; HttpOnly; SameSite=Lax" . (in_array(host(), ['localhost', '127.0.0.1'], true) ? '' : '; Secure')); }
function open_for() { global $owner; $t = bin2hex(random_bytes(32)); $l = array_filter(isset($owner['in']) ? $owner['in'] : [], function ($x) { return $x > time(); }); arsort($l); $owner['in'] = array_slice($l, 0, 9, true) + [hash('sha256', $t) => time() + 15552000]; cookie($t, 15552000); }

/** The first password. */
function first() {
    global $owner; $pass = field('pass'); $mail = trim(field('mail'));
    if (size($pass) < 10 || strlen($pass) > 200) return 'short'; if ($mail !== '' && !filter_var($mail, FILTER_VALIDATE_EMAIL)) return 'mailno';
    if (!lock()) return 'folder'; $owner = get('owner'); if (!empty($owner['pass'])) return 'set';
    $owner = ['pass' => password_hash(digest($pass), PASSWORD_DEFAULT), 'key' => isset($owner['key']) ? $owner['key'] : bin2hex(random_bytes(32)), 'mail' => $mail, 'told' => 0, 'in' => []]; open_for();
    if (!put('owner', $owner)) return 'folder'; unlock(); if ($mail !== '') hello(); return $mail !== '' ? 'first2' : 'first';
}
/** PHP's own way of keeping passwords reads only the first 72 letters; this makes every letter count. */
function digest($pass) { return base64_encode(hash('sha256', $pass, true)); }

function enter() {
    global $owner; if (!lock()) return 'disk';
    if (often('in:' . who(), 8, 900) || often('in:all', 60, 3600)) return 'slow'; unlock();
    if (!password_verify(digest(field('pass')), $owner['pass'])) { usleep(300000); return 'wrong'; }
    if (!lock()) return 'disk'; $owner = get('owner'); open_for(); return put('owner', $owner) ? 'in' : 'disk';
}
function when() { return free() ? 'when there is a new comment' : 'when a comment is waiting'; }
function hello() { letter('Messages about comments are on', 'From now on you get a message like this one ' . when() . " on Mondovelle.\n\nOpen your comments:\n{address}"); }

/** One press of a button on the page. */
function act($do, $me) {
    global $owner; if (!lock()) return 'disk'; $owner = get('owner'); $id = field('id'); $wait = get('wait');
    if ($do === 'yes' || $do === 'no') {
        $i = place($wait, $id); if ($i < 0) return 'gone'; $c = $wait[$i]; array_splice($wait, $i, 1);
        if ($do === 'yes') {
            $l = get('on-' . $c['of']); if (place($l, $id) < 0) $l[] = ['i' => $c['i'], 'n' => $c['n'], 'x' => $c['x'], 't' => $c['t']];
            usort($l, function ($a, $b) { return $b['t'] - $a['t']; }); if (!keep($c['of'], $l)) return 'disk';
        }
        return put('wait', $wait) ? $do : 'disk';
    }
    if ($do === 'none') { $at = (int) field('at'); return put('wait', array_values(array_filter($wait, function ($x) use ($at) { return $x['t'] > $at; }))) ? 'none' : 'disk'; } // what came in since the page was opened stays
    if ($do === 'off') { $of = field('of'); if (!valid($of)) return 'gone'; $l = get("on-$of"); $i = place($l, $id); if ($i < 0) return 'gone'; array_splice($l, $i, 1); return keep($of, $l) ? 'off' : 'disk'; }
    if ($do === 'mail') {
        $mail = trim(field('mail')); if ($mail !== '' && !filter_var($mail, FILTER_VALIDATE_EMAIL)) return 'mailno';
        $owner['mail'] = $mail; $owner['told'] = 0; if (!put('owner', $owner)) return 'disk'; unlock(); if ($mail !== '') hello(); return $mail === '' ? 'mailoff' : 'mail';
    }
    if ($do === 'out') { unset($owner['in'][hash('sha256', $me)]); put('owner', $owner); cookie('', 0); return 'out'; }
    return 'page';
}
function place($l, $id) { foreach ($l as $i => $x) if ($x['i'] === $id) return $i; return -1; }
/** Writes the comments under one article, and their number. */
function keep($of, $l) { if (!put("on-$of", $l)) return false; $n = get('count'); $n[$of] = count($l); if (!$l) unset($n[$of]); return put('count', $n); }

function form_first() {
    global $WAIT; $end = date('g:i A', (int) @filectime(__FILE__) + $WAIT);
    return '<p>' . (free() ? '' : 'With this password you open this page and decide which comments appear on Mondovelle. ') . 'Choose one that you use nowhere else, and let your browser remember it.</p><p>You can do that until ' . $end . ', New York time.</p>'
        . '<form method="post"><input type="hidden" name="do" value="set"><label for="p">New password, at least 10 characters</label><input id="p" name="pass" type="password" autocomplete="new-password" minlength="10" maxlength="200" required>'
        . '<label for="e">Your email address, if you want a message ' . when() . '. You can leave this empty.</label><input id="e" name="mail" type="email" autocomplete="email" maxlength="200"><div class="b"><button>' . (free() ? 'Save' : 'Save and open the comments') . '</button></div></form>';
}

function listing($m, $me) {
    global $owner, $dir, $SITE; $known = known(); $t = '<input type="hidden" name="t" value="' . seal("form|$me") . '">'; $wait = get('wait'); $n = count($wait);
    $go = function ($do, $word, $more = '', $ask = '', $cls = '') use ($t) { return '<form method="post"' . ($ask ? ' data-ask="' . h($ask) . '"' : '') . '><input type="hidden" name="do" value="' . $do . '">' . $t . $more . '<button' . ($cls ? " class=\"$cls\"" : '') . '>' . $word . '</button></form>'; };
    $one = function ($x, $of, $buttons) use ($known, $SITE) {
        $on = isset($known[$of]) ? 'Under <a href="' . h($SITE . $known[$of][1]) . '" target="_blank" rel="noopener">' . h($known[$of][0]) . '</a>' : 'Under an article that is no longer on the site';
        return '<article class="c"><b>' . h($x['n']) . '</b> <small>' . date('F j, g:i A', $x['t']) . '</small><small class="u">' . $on . '</small><p>' . h($x['x']) . '</p><div class="b">' . $buttons . '</div></article>';
    };
    $id = function ($x) { return '<input type="hidden" name="id" value="' . h($x['i']) . '">'; };
    $free = free(); $out = $n ? '' : ($free ? '<p>New comments appear on the site at once. Here you can remove them.</p>' : '<p>New comments appear here first. Readers see them after you press Publish.</p>');
    foreach (array_slice(array_reverse($wait), 0, 100) as $x) $out .= $one($x, $x['of'], $go('yes', 'Publish', $id($x)) . $go('no', 'Delete', $id($x), 'Delete this comment for good?', 'q'));
    if ($n > 100) $out .= '<p>' . ($n - 100) . ' more wait behind these.</p>';
    if ($n > 4) $out .= '<div class="b">' . $go('none', "Delete all $n that are waiting", '<input type="hidden" name="at" value="' . time() . '">', "Delete all $n waiting comments for good?", 'q') . '</div>';
    $on = []; foreach ((array) glob("$dir/.ht-on-*.json") as $f) { $of = substr(basename((string) $f, '.json'), 7); if (valid($of)) foreach (get("on-$of") as $x) $on[] = $x + ['of' => $of]; }
    usort($on, function ($a, $b) { return $b['t'] - $a['t']; }); $k = count($on);
    if ($n || !$free) { $out .= '<h2>On the site' . ($k ? ": $k" : '') . '</h2>'; if (!$k) $out .= '<p>Nothing has been published yet.</p>'; }
    foreach (array_slice($on, 0, 100) as $x) $out .= $one($x, $x['of'], $go('off', 'Remove', $id($x) . '<input type="hidden" name="of" value="' . h($x['of']) . '">', 'Remove this comment from the site for good?', 'q'));
    $mail = isset($owner['mail']) ? $owner['mail'] : '';
    $out .= '<h2>Message by email</h2><form method="post"><input type="hidden" name="do" value="mail">' . $t . '<label for="e">' . ($mail !== '' ? 'You get a message at this address ' . when() . '. Empty the field to stop it.' : 'Enter your address if you want a message ' . when() . '.') . '</label><input id="e" name="mail" type="email" autocomplete="email" maxlength="200" value="' . h($mail) . '"><div class="b"><button>Save</button></div></form>';
    page($n === 0 ? ($free ? ($k === 0 ? 'No comments yet' : ($k === 1 ? '1 comment on the site' : "$k comments on the site")) : 'No comment is waiting') : ($n === 1 ? '1 comment is waiting' : "$n comments are waiting"), $m, $out . '<div class="b end">' . $go('out', 'Sign out', '', '', 'q') . '</div>');
}

/** Asks before something is deleted, and keeps a second press from sending the same thing again. */
function script() { return "document.addEventListener('submit',function(e){var q=e.target.getAttribute('data-ask');if(q&&!confirm(q))e.preventDefault();else setTimeout(function(){e.target.querySelector('button').disabled=true},0)});addEventListener('pageshow',function(e){if(e.persisted)location.reload()})"; }

function page($title, $m, $body) {
    global $SITE; $to = in_array(host(), ['localhost', '127.0.0.1'], true) ? 'talk.php' : "$SITE/talk.php?s"; // a password never leaves the browser without encryption
    $good = ['first' => 'Your password is set, and comments are open.', 'first2' => 'Your password is set, and comments are open. A test message is on its way to your address. If it does not arrive, look in the spam folder.', 'in' => '', 'yes' => 'Published. Readers see it now.', 'no' => 'Deleted.', 'none' => 'Deleted.', 'off' => 'Removed from the site.', 'mail' => 'Saved. A test message is on its way. If it does not arrive, look in the spam folder.', 'mailoff' => 'Saved. You get no more messages.', 'out' => 'You are signed out on this device.'];
    $bad = ['short' => 'Please choose a password with at least 10 characters.', 'mailno' => 'That does not look like an email address.', 'wrong' => 'That password is not right.', 'slow' => 'Too many attempts. Please try again in an hour.', 'late' => 'The hour for the first password is over.', 'set' => 'A password has already been chosen.', 'gone' => 'That comment was dealt with already.', 'page' => 'That did not work. Please try once more.', 'disk' => 'The server could not save this. Please try again.', 'folder' => 'PHP may not write to this folder. In the File Manager, set the permissions of the folder to 755.'];
    $note = isset($good[$m]) && $good[$m] !== '' ? '<p class="m" role="status">' . $good[$m] . '</p>' : (isset($bad[$m]) ? '<p class="m no" role="alert">' . $bad[$m] . '</p>' : '');
    header('Content-Type: text/html; charset=utf-8'); ?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title><?php echo $title; ?> | Mondovelle</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;font:18px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:#0b1530;background:linear-gradient(#fff,#eef4ff) fixed}
main{width:min(680px,100% - 36px);margin:0 auto;padding:30px 0 60px}
.logo{display:flex;align-items:center;font-size:27px;font-weight:800;letter-spacing:-.04em}
.logo i{width:.74em;height:.74em;margin:.1em .02em 0;border-radius:50%;background:radial-gradient(circle at 34% 26%,#fff 0 9%,#ffffff00 26%),radial-gradient(circle at 50% 40%,#4b94ff,#0b5cff 55%,#0033b8)}
h1{font-size:clamp(30px,7vw,42px);line-height:1.1;letter-spacing:-.035em;margin:26px 0 12px;text-wrap:balance}
h2{font-size:25px;line-height:1.2;letter-spacing:-.02em;margin:46px 0 10px}
p{margin:0 0 12px}
.c{margin:16px 0;padding:18px 20px;border-radius:22px;background:#fff;box-shadow:0 0 0 1px #e3e9f4,0 16px 28px -20px #0b153080}
.c b{font-size:19px}.c small{color:#55607d;font-size:15px;margin-left:6px}.c small.u{display:block;margin:2px 0 0}.c a{color:#0a49d1;font-weight:600}
.c p{white-space:pre-line;overflow-wrap:anywhere;margin:12px 0 16px}
.b{display:flex;flex-wrap:wrap;gap:10px}.b form{margin:0}form>.b{margin-top:18px}.end{margin-top:54px}
button{font:inherit;font-weight:700;min-height:48px;color:#fff;background:linear-gradient(#4b94ff,#0b5cff 50%,#0050ea);border:0;border-radius:99px;padding:10px 28px;cursor:pointer;box-shadow:inset 0 1px 0 #ffffff88,0 6px 16px #0b5cff40}
button.q{color:#a3112c;background:#fff;box-shadow:inset 0 0 0 1.5px #e6b9c1}button[disabled]{opacity:.5}
button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid #0b5cff;outline-offset:2px}
label{display:block;font-weight:650;line-height:1.4;margin:20px 0 8px}
input{width:100%;font:inherit;color:inherit;padding:12px 16px;min-height:52px;background:#fff;border:1px solid #aab6cf;border-radius:14px}
.m{padding:12px 18px;border-radius:16px;background:#e4f5ea;font-weight:600}.m.no{background:#fde8ec}
</style>
</head>
<body>
<main>
<div class="logo" role="img" aria-label="Mondovelle"><span aria-hidden="true">m</span><i></i><span aria-hidden="true">ndovelle</span></div>
<h1><?php echo $title; ?></h1>
<?php echo $note, str_replace('<form method="post"', '<form method="post" action="' . h($to) . '"', $body), "\n"; ?>
</main>
<script><?php echo script(); ?></script>
</body>
</html>
<?php }
