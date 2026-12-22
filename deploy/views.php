<?php
/**
 * Mondovelle view counter, for Bluehost and any other host with PHP.
 *
 * Put this file beside update.php, in the folder that mondovelle.com opens. To see whether it works, visit
 * https://mondovelle.com/views.php
 *
 * The pages of the site call it when someone opens an article, and it answers with the numbers to show beside the eye.
 * It keeps one small file per article, in the folder .htviews: each view adds one dot, so the size of the file is the
 * number of views. Nothing about the reader is kept: no address, no name, no time.
 */
namespace Mondovelle;

ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
$dir = __DIR__ . '/.htviews'; // web servers never show files that begin with .ht

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Content-Type: text/plain; charset=utf-8');
    if (!add('.httest')) exit('Not working yet: PHP may not write to this folder. In the file manager, set the permissions of the folder to 755.');
    @unlink($dir . '/.httest');
    exit(known() ? 'The view counter is working.' : 'The view counter is in place. The numbers appear after the next update of the site. If this message stays, open update.php once.');
}

$known = known();
$hit = field('hit');
if ($hit !== '' && isset($known[$hit]) && reader() && add('.ht-' . $hit) && mt_rand(1, 400) === 1) tidy($known);
$views = [];
foreach (array_slice(explode(',', field('ids')), 0, 400) as $id) {
    if (isset($known[$id]) && ($n = (int) @filesize($dir . '/.ht-' . $id))) $views[$id] = $n;
}
header('Content-Type: application/json');
echo json_encode(['v' => (object) $views]);


/* ================================================================ */

function field($name) { return isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : ''; }

/** The articles that the site has now. The builder lists them, so nobody can make this file count anything else. */
function known() {
    $j = json_decode((string) @file_get_contents(__DIR__ . '/data/ids.json'), true); $out = [];
    if (is_array($j)) foreach ($j as $id) if (is_string($id) && preg_match('~^[a-z0-9]{1,24}$~D', $id)) $out[$id] = 1;
    return $out;
}

/** One dot more. The system adds it at the end of the file in one go, so two readers at once both count. */
function add($name) {
    global $dir;
    if (!is_dir($dir) && !@mkdir($dir, 0755) && !is_dir($dir)) return false;
    return @file_put_contents($dir . '/' . $name, '.', FILE_APPEND | LOCK_EX) === 1;
}

/** A person's browser on a page of this very site, and not a search engine or another program. */
function reader() {
    $who = isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
    $from = isset($_SERVER['HTTP_ORIGIN']) ? parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST) : '';
    $here = preg_replace('~:\d+$~', '', isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '');
    return $who !== '' && $from && strcasecmp($from, $here) === 0
        && !preg_match('~(?<!cu)bot\b|crawl|spider|slurp|preview|headless|lighthouse|page ?speed|externalhit|monitor|scrap|python|curl|wget|java/|go-http~i', $who);
}

/** Now and then: forget the articles that left the site and that nobody has opened for three months. */
function tidy($known) {
    global $dir;
    if (count($known) < 10) return;
    foreach ((array) @scandir($dir) as $f) if (strpos((string) $f, '.ht-') === 0 && !isset($known[substr($f, 4)]) && time() - @filemtime($dir . '/' . $f) > 90 * 86400) @unlink($dir . '/' . $f);
}
