<?php
/**
 * Mondovelle updater, for Bluehost and any other host with PHP.
 *
 * Put this one file in the folder that mondovelle.com opens, then visit https://mondovelle.com/update.php
 * It collects the newest build of the site from GitHub and puts it in this folder. After that it runs by itself:
 * GitHub calls it after every build, and a reader's browser calls it when the page it shows is old.
 *
 * It writes only plain website files (pages, pictures, styles, browser scripts), never PHP,
 * and it removes only files that it wrote itself.
 */
namespace Mondovelle;

$SITE = 'https://mondovelle.com';
$FROM = 'https://github.com/josuestfort/mondovelle/releases/download/live/';

ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
if (!isset($_GET['q'])) { page($SITE); exit; }

@set_time_limit(120);
ignore_user_abort(true);
$dir = __DIR__;
$memo = $dir . '/.htmondovelle.json'; // web servers never show files that begin with .ht
$start = microtime(true);
$budget = 12; // seconds per call; a long job goes on in the next call

$state = json_decode((string) @file_get_contents($memo), true);
if (!is_array($state)) $state = [];
$state += ['parts' => [], 'old' => [], 'checked' => 0, 'done' => false, 'id' => 0, 'rules' => ''];
if ($state['done'] && abs(time() - $state['checked']) < 45 && is_file($dir . '/index.html')) answer(true, 'Everything is up to date.', ['id' => $state['id'], 'rested' => true]);

if (!function_exists('gzinflate')) problem('PHP on this host has no zlib. Please ask the host to turn it on.');
$lock = @fopen($dir . '/.htmondovelle.lock', 'c');
if (!$lock) problem('PHP may not write to this folder. In the file manager, set the permissions of the folder to 755.');
$taken = 0;
if (!flock($lock, LOCK_EX | LOCK_NB, $taken) && $taken) answer(false, 'An update is already running.', ['busy' => true]);

/* ---- what is the newest build? ---- */
list($code, $text) = fetch($FROM . 'version.json');
$version = json_decode($text, true);
if ($code === 404) problem('The first build is not ready yet. Please try again in a few minutes.');
if ($code !== 200 || empty($version['id']) || empty($version['parts'])) problem('GitHub did not answer as expected (code ' . $code . '). Please try again in a few minutes.');

/* ---- collect the parts that changed ---- */
$of = count($version['parts']); $n = 0; $written = 0;
foreach ($version['parts'] as $p) {
    $n++;
    if (!preg_match('~^[a-z0-9-]+$~D', $p['name']) || !preg_match('~^[a-z0-9-]+\.zip$~D', $p['file'])) continue;
    $had = isset($state['parts'][$p['name']]) ? $state['parts'][$p['name']] : ['sha' => '', 'files' => []];
    if ($had['sha'] === $p['sha256'] && ($p['name'] !== 'pages' || is_file($dir . '/index.html'))) continue;
    if ($written && microtime(true) - $start > $budget) later($n - 1, $of);

    list($code, $zip) = fetch($FROM . $p['file']);
    if ($code !== 200 || !hash_equals($p['sha256'], hash('sha256', $zip))) problem('Part ' . $n . ' of ' . $of . ' did not arrive in full (code ' . $code . '). Please try again.');
    $list = zip_list($zip);
    if ($list === null) problem('Part ' . $n . ' of ' . $of . ' could not be read. Please try again.');

    $files = $had['files']; $here = [];
    foreach ($list as $name => $f) {
        if (!allowed($name)) continue;
        $path = $dir . '/' . $name; $here[$name] = 1;
        if (isset($files[$name]) && $files[$name] === $f['crc'] && is_file($path) && filesize($path) === $f['size']) continue;
        $data = zip_get($zip, $f); $ok = $data !== null && put($path, $data);
        if ($ok) { $files[$name] = $f['crc']; $written++; }
        if ($ok && microtime(true) - $start < $budget) continue;
        // out of time, or out of luck: remember what is in place, so that the next call goes on from here
        $state['parts'][$p['name']] = ['sha' => '', 'files' => $files];
        if ($ok) later($n - 1 + count($here) / count($list), $of);
        $state['done'] = false; save();
        problem('The file ' . $name . ' could not be written. The disk may be full, or the folder may be read-only.');
    }
    // files that this part no longer holds are removed at the very end, when everything new is in place
    $state['old'] += array_diff_key($files, $here);
    $state['parts'][$p['name']] = ['sha' => $p['sha256'], 'files' => array_intersect_key($files, $here)];
    save();
}

/* ---- remove what the site no longer uses ---- */
$names = array_column($version['parts'], 'name'); $keep = [];
foreach ($state['parts'] as $k => $p) if (in_array($k, $names, true)) $keep += $p['files']; else { $state['old'] += $p['files']; unset($state['parts'][$k]); }
foreach ($state['old'] as $name => $x) if (!isset($keep[$name]) && allowed($name)) {
    @unlink($dir . '/' . $name);
    for ($d = dirname($name); $d !== '.' && @rmdir($dir . '/' . $d); $d = dirname($d));
}
$state['old'] = [];
$rules = rules();
$state['done'] = true; $state['checked'] = time(); $state['id'] = $version['id'];
if (!save()) problem('The site is in place, but the updater could not save its notes. The disk may be full, or the folder may be read-only.');
answer(true, $written ? 'The newest edition is in place.' : 'Everything is up to date.', ['id' => $version['id'], 'files' => $written, 'rules' => $rules]);


/* ================================================================ */

function answer($done, $say, $more = []) { header('Content-Type: application/json'); echo json_encode(['done' => $done, 'say' => $say] + $more); exit; }
function problem($say) { answer(false, $say, ['error' => true]); }
function later($part, $of) { global $state; $state['done'] = false; save(); answer(false, 'Copying files.', ['part' => round($part, 2), 'of' => $of]); }
function save() { global $state, $memo; return put($memo, json_encode($state)); }

function fetch($url) {
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5, CURLOPT_CONNECTTIMEOUT => 15, CURLOPT_TIMEOUT => 80, CURLOPT_USERAGENT => 'Mondovelle updater']);
        $b = curl_exec($c);
        return [(int) curl_getinfo($c, CURLINFO_HTTP_CODE), $b === false ? '' : $b];
    }
    $b = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 80, 'user_agent' => 'Mondovelle updater']]));
    return $b === false ? [0, ''] : [200, $b];
}

/** Writes beside the old file and then swaps, so that a reader never gets half a page. */
function put($path, $data) {
    $d = dirname($path);
    if (!is_dir($d) && !@mkdir($d, 0755, true) && !is_dir($d)) return false;
    if (is_dir($path)) return false;
    $tmp = $d . '/.ht' . bin2hex(random_bytes(6));
    if (@file_put_contents($tmp, $data) !== strlen($data)) { @unlink($tmp); return false; }
    @chmod($tmp, 0644);
    if (@rename($tmp, $path)) return true;
    @unlink($tmp); return false;
}

/** Only ordinary website files, only inside this folder, nothing hidden and nothing that could run on the server. */
function allowed($n) {
    return preg_match('~^[A-Za-z0-9_-][A-Za-z0-9._-]*(/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$~D', $n)
        && preg_match('~\.(html|css|js|json|webp|jpe?g|png|svg|woff2|txt|xml|webmanifest)$~D', $n)
        && !preg_match('~\.(php\d?|phtml|phar|cgi|pl|py|sh)(\.|$)~i', $n);
}

/** Reads the site's zip files without PHP's zip extension, which some hosts leave out. */
function zip_list($z) {
    $e = strrpos($z, "PK\x05\x06"); if ($e === false || strlen($z) < $e + 22) return null;
    $h = unpack('vtotal/Vsize/Vat', substr($z, $e + 10, 10)); $at = $h['at']; $out = [];
    for ($i = 0; $i < $h['total']; $i++) {
        if (substr($z, $at, 4) !== "PK\x01\x02" || strlen($z) < $at + 46) return null;
        $f = unpack('vmethod/vtime/vdate/Vcrc/Vpacked/Vsize/vname/vextra/vnote/vdisk/vinner/Vouter/Vat', substr($z, $at + 10, 36));
        $out[substr($z, $at + 46, $f['name'])] = $f; $at += 46 + $f['name'] + $f['extra'] + $f['note'];
    }
    return $out;
}
function zip_get($z, $f) {
    $l = unpack('vname/vextra', substr($z, $f['at'] + 26, 4));
    $d = substr($z, $f['at'] + 30 + $l['name'] + $l['extra'], $f['packed']);
    if ($f['method'] === 8) $d = $f['size'] ? @gzinflate($d) : '';
    return is_string($d) && strlen($d) === $f['size'] && crc32($d) === $f['crc'] ? $d : null;
}

/**
 * Adds a few lines at the top of .htaccess: the home page, the "page not found" page, one address with no www,
 * and how long browsers may keep files. Everything else in that file stays. Afterwards it opens the site to check:
 * if the host does not accept the lines, it tries a shorter version, and then puts the old file back.
 */
function rules() {
    global $dir, $SITE, $state;
    $short = <<<'HT'
DirectoryIndex index.html index.php
ErrorDocument 404 /404.html
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\.(.+)$ [NC]
RewriteRule ^ https://%1%{REQUEST_URI} [R=301,L]
RewriteRule ^(lib|src|test|content|deploy)/ - [R=404,L]
RewriteRule ^(README\.md|build\.mjs|feeds\.json|package\.json|site\.config\.json)$ - [R=404,L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ - [R=404,L]
</IfModule>
HT;
    $long = $short . "\n" . <<<'HT'
<IfModule mod_mime.c>
AddType image/webp .webp
AddType font/woff2 .woff2
AddType application/manifest+json .webmanifest
AddCharset utf-8 .html .css .js .json .svg .xml .txt .webmanifest
</IfModule>
<IfModule mod_headers.c>
Header set X-Content-Type-Options "nosniff"
Header set Referrer-Policy "strict-origin-when-cross-origin"
<FilesMatch "\.(webp|jpg|png|woff2)$">
Header set Cache-Control "public, max-age=2592000"
</FilesMatch>
<FilesMatch "\.(css|js|svg)$">
Header set Cache-Control "public, max-age=600"
</FilesMatch>
<FilesMatch "\.(html|json|xml|txt|webmanifest)$">
Header set Cache-Control "public, max-age=60, must-revalidate"
</FilesMatch>
</IfModule>
<IfModule mod_deflate.c>
<IfModule mod_filter.c>
AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml text/javascript application/javascript application/json application/xml application/manifest+json image/svg+xml
</IfModule>
</IfModule>
HT;
    // addresses with http lead to https, except the files with which the host renews its certificate. Two conditions, because some hosts end https in front of the server: without the second one the page would lead to itself for ever
    $plain = ['long' => $long, 'short' => $short];
    $safe = <<<'HT'
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP:X-Forwarded-Proto} !=https [NC]
RewriteCond %{REQUEST_URI} !^/\.well-known/
RewriteRule ^ SITE%{REQUEST_URI} [R=301,L]
HT;
    if (strpos($SITE, 'https://') === 0) $long = str_replace('RewriteRule ^(lib|src', str_replace('SITE', $SITE, $safe) . "\nRewriteRule ^(lib|src", $long);
    $file = $dir . '/.htaccess'; $old = is_file($file) ? (string) file_get_contents($file) : null;
    $rest = ltrim(preg_replace('~# BEGIN Mondovelle.*?# END Mondovelle\n?~s', '', str_replace("\r\n", "\n", (string) $old)), "\n");
    $tries = []; foreach (($long === $plain['long'] ? [] : ['https' => $long]) + $plain as $k => $b) $tries[$k] = "# BEGIN Mondovelle\n" . str_replace("\r", '', $b) . "\n# END Mondovelle\n" . ($rest === '' ? '' : "\n" . $rest);
    $best = key($tries); $known = $state['rules'] === md5($long); // the best lines were turned down before
    foreach ($tries as $k => $new) if ($new === $old && ($k === $best || $known)) return $k;
    if ($known) return 'none';
    foreach ($tries as $k => $new) {
        if (!put($file, $new)) break;
        list($code) = fetch($SITE . '/index.html?check=' . mt_rand());
        if ($k === 'https' ? $code === 200 : ($code >= 200 && $code < 500 || $code === 0 && $k === 'short')) { if ($k !== $best) $state['rules'] = md5($long); return $k; } // 0: this host cannot open its own site
    }
    if ($old === null) @unlink($file); else put($file, $old);
    $state['rules'] = md5($long); return 'none';
}

/** What a person sees. The page asks for the work step by step and shows how far it is. */
function page($site) {
    header('Content-Type: text/html; charset=utf-8'); ?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mondovelle updater</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;font:18px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:#0b1530;background:linear-gradient(#fff,#eef4ff)}
main{width:min(560px,100% - 40px);padding:34px 0}
.logo{display:flex;align-items:center;font-size:27px;font-weight:800;letter-spacing:-.04em}
.logo i{width:.74em;height:.74em;margin:.1em .02em 0;border-radius:50%;background:radial-gradient(circle at 34% 26%,#fff 0 9%,#ffffff00 26%),radial-gradient(circle at 50% 40%,#4b94ff,#0b5cff 55%,#0033b8)}
h1{font-size:clamp(30px,7vw,42px);line-height:1.08;letter-spacing:-.035em;margin:26px 0 10px;text-wrap:balance}
p{margin:0 0 12px;max-width:46ch}
.bar{height:16px;border-radius:99px;background:#dfe8f8;box-shadow:inset 0 1px 3px #0b153033;overflow:hidden;margin:24px 0}
.bar i{display:block;height:100%;width:4%;border-radius:99px;background:linear-gradient(#8fc0ff,#2f78ff 48%,#0b5cff 52%,#0047d6);transition:width .5s}
a,button{display:inline-block;font:inherit;font-weight:700;color:#fff;background:linear-gradient(#4b94ff,#0b5cff 50%,#0050ea);border:0;border-radius:99px;padding:13px 28px;text-decoration:none;cursor:pointer;box-shadow:inset 0 1px 0 #ffffff88,0 6px 16px #0b5cff40}
[hidden]{display:none}
</style>
</head>
<body>
<main>
<div class="logo" role="img" aria-label="Mondovelle"><span aria-hidden="true">m</span><i></i><span aria-hidden="true">ndovelle</span></div>
<h1 id="h" aria-live="polite">Getting the newest edition</h1>
<p id="say">This takes about a minute the first time. Please keep this page open.</p>
<div class="bar"><i id="bar"></i></div>
<a id="open" href="<?php echo htmlspecialchars($site); ?>/" hidden>Open the site</a>
<button id="again" type="button" hidden>Try again</button>
<noscript><p>Please turn on JavaScript in your browser for this page.</p></noscript>
</main>
<script>
var $ = function (id) { return document.getElementById(id); }, wait = function (s) { return new Promise(function (r) { setTimeout(r, s * 1000); }); };
async function run() {
  $('again').hidden = true; var misses = 0;
  for (;;) {
    var j = null, code = 0;
    try { var r = await fetch('?q=1&t=' + Date.now(), { cache: 'no-store' }); code = r.status; j = await r.json(); } catch (e) { j = null; }
    if (!j) { if (++misses < 4) { await wait(3); continue; } return stop('The server did not answer as expected' + (code ? ' (code ' + code + ')' : '') + '. Please try again in a few minutes.'); }
    misses = 0;
    if (j.error) return stop(j.say);
    if (j.of) $('bar').style.width = Math.max(4, Math.round(100 * j.part / j.of)) + '%';
    if (j.done) { $('bar').style.width = '100%'; $('h').textContent = 'Mondovelle is online'; $('say').textContent = j.say + ' From now on the site updates by itself. You do not need to come back to this page.'; $('open').hidden = false; return; }
    $('say').textContent = (j.busy ? j.say : 'Copying the pages and pictures.') + ' Please keep this page open.'; if (j.busy) await wait(2);
  }
}
function stop(say) { $('h').textContent = 'Not finished yet'; $('say').textContent = say; $('again').hidden = false; }
$('again').onclick = function () { $('h').textContent = 'Getting the newest edition'; $('say').textContent = 'One moment.'; run(); };
run();
</script>
</body>
</html>
<?php }
