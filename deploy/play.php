<?php
/**
 * Mondovelle online games, for Bluehost and any other host with PHP.
 *
 * Put this file beside update.php, in the folder that mondovelle.com opens. From then on two people in different places
 * can play against each other: one opens a game and sends the link, the other opens the link.
 *
 * This file knows no rules. It keeps the list of moves of each game and tells both pages what is new; each page checks
 * that the other one plays by the rules. Which games there are, how many one connection may open and how often the pages
 * ask: the site says so ("onlineRules" in site.config.json). A change there needs no new upload.
 *
 * Everything stays in the folder .htgames, in files that web servers never show: the moves, and no names. An invitation
 * that nobody used goes after a day, a game seven days after its last move. A scrambled form of the sender's address is
 * kept for a few hours, against floods of new games.
 */
namespace Mondovelle;

$dir = __DIR__ . '/.htgames'; // web servers never show files that begin with .ht
$held = null;

ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('X-Content-Type-Options: nosniff');

// whoever builds the site asks whether this file is in place and can write
if ($_SERVER['REQUEST_METHOD'] !== 'POST') say(['on' => rule('off') !== true && lock() && is_writable($dir)]);
say(answer());


function answer() {
    global $dir;
    if (!here()) return ['no' => 'page'];
    if (rule('off') === true) return ['no' => 'off'];
    if (time() - (int) @filemtime("$dir/.ht-limit.json") > 43200) @unlink("$dir/.ht-limit.json"); // the scrambled addresses
    $do = field('do'); $id = strtoupper(field('id'));
    if ($do === 'new' || $do === 'find') return fresh($do === 'find');
    if ($do === 'look') return ['w' => waiting(field('g')) !== ''];
    if (!preg_match('~^[B-DF-HJ-NP-TV-Z2-9]{6}$~D', $id)) return ['no' => 'gone'];
    if ($do === 'join') { if (!lock()) return ['no' => 'disk']; return often('join:' . who(), 200, 600) ? ['no' => 'often'] : sit($id); }
    if ($do === 'say') return add($id);
    $x = get("g-$id"); if (!$x) return ['no' => 'gone'];
    if ($do === 'peek') return ['g' => $x['g'], 'o' => $x['o'], 'p' => $x['p'], 'free' => spare($x)];
    if ($do === 'see') return ($me = seat($x)) < 0 ? ['no' => 'key'] : view($id, $x, $me);
    return ['no' => 'page'];
}

/** A new game; seat 0 begins. With $any the page takes whoever comes, so first it looks for somebody who is waiting already. */
function fresh($any) {
    global $dir; $g = field('g'); $o = field('o'); $s = field('s'); $games = rule('games'); $most = rule('most');
    if (!in_array($g, is_array($games) ? $games : ['chess', 'checkers', 'ludo', 'eights'], true) || !preg_match('~^[a-z0-9]{0,12}$~D', $o)) return ['no' => 'page'];
    $most = is_array($most) && count($most) === 3 ? array_map('intval', array_values($most)) : [60, 600, 3000]; // new games from one address in ten minutes and in half a day (many phones can share one address), and all games together
    if (!lock()) return ['no' => 'disk'];
    if ($any && ($id = waiting($g)) !== '') { $a = sit($id); if (!isset($a['no'])) return $a; }
    if (often('new:' . who(), $most[0], 600) || often('day:' . who(), $most[1], 43200)) return ['no' => 'often'];
    sweep(); if (count((array) glob("$dir/.ht-g-*.json")) >= $most[2]) return ['no' => 'full'];
    do { $id = ''; for ($i = 0; $i < 6; $i++) $id .= substr('BCDFGHJKMNPQRSTVWXYZ23456789', random_int(0, 27), 1); } while (is_file("$dir/.ht-g-$id.json")); // no vowels, so no words
    $me = $s === '0' || $s === '1' ? (int) $s : random_int(0, 1); $key = bin2hex(random_bytes(16));
    $x = ['g' => $g, 'o' => $o, 'z' => random_int(0, 2147483647), 'p' => $any ? 1 : 0, 'k' => ['', ''], 'e' => []]; $x['k'][$me] = hash('sha256', $key);
    if (!put("g-$id", $x)) return ['no' => 'disk'];
    if ($any) { $w = get('open'); $w[$g] = $id; put('open', $w); }
    return ['id' => $id, 'key' => $key, 'me' => $me] + view($id, $x, $me);
}

/** Takes the free seat. Only between lock() and the end. */
function sit($id) {
    $x = get("g-$id"); if (!$x) return ['no' => 'gone']; $me = spare($x); if ($me < 0) return ['no' => 'full'];
    $key = bin2hex(random_bytes(16)); $x['k'][$me] = hash('sha256', $key); if (!put("g-$id", $x)) return ['no' => 'disk'];
    return ['id' => $id, 'key' => $key, 'me' => $me] + view($id, $x, $me);
}

/** Adds a move at the end of the list. Each one gets a number of chance from here, for dice and cards, so that nobody can choose it. */
function add($id) {
    $e = field('e'); if (!preg_match('~^[a-z][a-z0-9.]{0,60}$~D', $e)) return ['no' => 'page'];
    if (!lock()) return ['no' => 'disk']; $x = get("g-$id"); if (!$x) return ['no' => 'gone']; $me = seat($x); if ($me < 0) return ['no' => 'key'];
    if ($e === 'bye' && spare($x) >= 0) { drop($id); return ['no' => 'gone']; } // nobody had come yet
    $n = (int) field('n'); $c = count($x['e']); if ($n > $c || $n < 0) return ['no' => 'gone'];
    // fewer than $c: the other one was quicker, or the answer to this very move got lost. The page sees which, and sends again if it must
    if ($n === $c) { if ($c >= 1500) return ['no' => 'long']; $x['e'][] = [$me, $e, random_int(0, 2147483647)]; if (!put("g-$id", $x)) return ['no' => 'disk']; }
    return view($id, $x, $me);
}

/** What is new since number n, and how many seconds ago each of the two was here (null: not yet). */
function view($id, $x, $me) {
    global $dir; @touch("$dir/.ht-s-$id-$me", time()); $n = max(0, (int) field('n'));
    $out = ['e' => array_slice($x['e'], $n), 'a' => [ago($id, 0), ago($id, 1)]]; if (!$n) foreach (['g', 'o', 'z', 'p'] as $k) $out[$k] = $x[$k];
    if (is_array($w = rule('pace'))) $out['w'] = $w; return $out;
}
function ago($id, $s) { global $dir; $t = @filemtime("$dir/.ht-s-$id-$s"); return $t ? max(0, time() - $t) : null; }

/** The seat that is still free, or -1. */
function spare($x) { return !$x ? -1 : ($x['k'][0] === '' ? 0 : ($x['k'][1] === '' ? 1 : -1)); }
/** The seat that belongs to the key of this page, or -1. */
function seat($x) { $k = hash('sha256', field('key')); foreach ([0, 1] as $s) if ($x['k'][$s] !== '' && hash_equals($x['k'][$s], $k)) return $s; return -1; }
/** The game of somebody who waits for whoever comes and was here a moment ago. */
function waiting($g) {
    $w = get('open'); $id = isset($w[$g]) ? (string) $w[$g] : ''; if ($id === '') return '';
    $free = spare(get("g-$id")); if ($free < 0) return ''; $t = ago($id, 1 - $free); return $t !== null && $t < 20 ? $id : '';
}

/** Takes away what nobody needs any more. */
function sweep() {
    global $dir; $f = "$dir/.ht-swept"; if (time() - (int) @filemtime($f) < 1800) return; @touch($f);
    foreach ((array) glob("$dir/.ht-g-*.json") as $p) {
        $age = time() - (int) @filemtime($p); if ($age < 86400) continue;
        $id = substr(basename((string) $p, '.json'), 6); $x = get("g-$id"); if (!$x || $age > 604800 || spare($x) >= 0) drop($id);
    }
}
function drop($id) { global $dir; foreach (["g-$id.json", "s-$id-0", "s-$id-1"] as $f) @unlink("$dir/.ht-$f"); }

/** A person's browser on a page of this very site, and not another website or a program. */
function here() {
    $who = isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
    $from = isset($_SERVER['HTTP_ORIGIN']) ? parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST) : '';
    $host = preg_replace('~:\d+$~', '', isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '');
    return $who !== '' && $from && strcasecmp($from, $host) === 0 && !preg_match('~(?<!cu)bot\b|crawl|spider|headless|scrap|python|curl|wget|java/|go-http~i', $who);
}

/** A scrambled form of the sender's address. Of the long new kind it takes the half that stands for one household. */
function who() {
    $k = get('key'); if (empty($k['k'])) { $k = ['k' => bin2hex(random_bytes(32))]; put('key', $k); }
    $a = @inet_pton(isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '');
    return substr(hash_hmac('sha256', bin2hex(strlen((string) $a) === 16 ? substr($a, 0, 8) : (string) $a), $k['k']), 0, 20);
}
/** True if this has happened too often of late. If not, it is counted. Only between lock() and the end. */
function often($what, $most, $secs) {
    $now = time(); $all = [];
    foreach (get('limit') as $k => $times) if (is_array($times) && ($times = array_values(array_filter($times, function ($t) use ($now) { return $now - $t < 43200; })))) $all[$k] = $times;
    $n = 0; if (isset($all[$what])) foreach ($all[$what] as $t) if ($now - $t < $secs) $n++;
    if ($n >= $most) return true;
    $all[$what][] = $now; put('limit', $all); return false;
}

/* ---- the files ---- */

/** What the site says about online games. */
function rule($name) { static $j = null; if ($j === null) { $j = json_decode((string) @file_get_contents(__DIR__ . '/data/play.json'), true); if (!is_array($j)) $j = []; } return isset($j[$name]) ? $j[$name] : null; }
function get($name) { global $dir; $j = json_decode((string) @file_get_contents("$dir/.ht-$name.json"), true); return is_array($j) ? $j : []; }
/** In one go: a reader gets the old file or the new one, never half of it. */
function put($name, $data) {
    global $dir; $t = json_encode($data); $tmp = "$dir/.ht-" . bin2hex(random_bytes(6)) . '.tmp';
    if ($t !== false && @file_put_contents($tmp, $t) === strlen($t) && @rename($tmp, "$dir/.ht-$name.json")) return true;
    @unlink($tmp); return false;
}
/** One writer at a time. The lock opens by itself when the answer is out. */
function lock() {
    global $dir, $held; if ($held) return true;
    if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) return false;
    if (!is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    $held = @fopen("$dir/.ht-lock", 'c'); return $held && flock($held, LOCK_EX);
}
function field($name) { return isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : ''; }
function say($x) { echo json_encode($x, JSON_HEX_TAG); exit; }
