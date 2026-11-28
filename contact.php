<?php
declare(strict_types=1);

// Never print PHP warnings into the JSON response (they would break the form).
ini_set('display_errors', '0');
error_reporting(E_ALL);
date_default_timezone_set('Europe/Istanbul');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function text_length(string $value): int {
    $count = preg_match_all('/./us', $value);
    return $count === false ? strlen($value) : $count;
}

function respond(int $status, bool $success, string $message) {  // no `never` type: works on PHP 7.4+
    http_response_code($status);
    echo json_encode(
        ['success' => $success, 'message' => $message],
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, false, 'Bu adres yalnızca iletişim formu gönderimlerini kabul eder.');
}

if (!is_file(__DIR__ . '/config.php')) {
    respond(500, false, 'config.php dosyası sunucuda bulunamadı. Lütfen dosyayı contact.php ile aynı klasöre yükleyin.');
}
require_once __DIR__ . '/config.php';

if (!defined('MIRYAPI_TO_EMAIL') || !defined('MIRYAPI_FROM_EMAIL') || !defined('MIRYAPI_BRAND_NAME')) {
    respond(500, false, 'İletişim e-posta ayarları eksik (config.php).');
}
if (!filter_var(MIRYAPI_TO_EMAIL, FILTER_VALIDATE_EMAIL) ||
    !filter_var(MIRYAPI_FROM_EMAIL, FILTER_VALIDATE_EMAIL)) {
    respond(500, false, 'İletişim e-posta ayarları henüz yapılandırılmamış. Lütfen site yöneticisiyle iletişime geçin.');
}

// Basic anti-spam honeypot. Humans never see or fill this field.
$honeypot = trim((string)($_POST['website'] ?? ''));
if ($honeypot !== '') {
    respond(200, true, 'Mesajınız alındı. Teşekkür ederiz.');
}

// Reject messages submitted unrealistically quickly.
$startedAt = filter_var($_POST['form_started_at'] ?? null, FILTER_VALIDATE_INT);
$elapsed = ($startedAt !== false && $startedAt !== null) ? time() - $startedAt : null;
// Only trust plausible values: a visitor's clock can differ from the server's.
if ($elapsed !== null && $elapsed >= 0 && $elapsed < 2) {
    respond(429, false, 'Lütfen formu kontrol ederek tekrar gönderin.');
}

$name = trim((string)($_POST['name'] ?? ''));
$phone = trim((string)($_POST['phone'] ?? ''));
$email = trim((string)($_POST['email'] ?? ''));
$subject = trim((string)($_POST['subject'] ?? 'Genel bilgi'));
$message = trim((string)($_POST['message'] ?? ''));

$name = preg_replace('/\s+/u', ' ', strip_tags($name)) ?? '';
$phone = preg_replace('/[^0-9+\-\s().]/', '', $phone) ?? '';
$subject = preg_replace('/[\r\n]+/', ' ', strip_tags($subject)) ?? '';
$message = trim(strip_tags($message));

if (text_length($name) < 2 || text_length($name) > 80) {
    respond(422, false, 'Lütfen geçerli bir ad soyad girin.');
}
if (text_length($phone) < 7 || text_length($phone) > 25) {
    respond(422, false, 'Lütfen geçerli bir telefon numarası girin.');
}
if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 120 || preg_match('/[\r\n]/', $email))) {
    respond(422, false, 'Lütfen geçerli bir e-posta adresi girin.');
}
if (text_length($message) < 10 || text_length($message) > 4000) {
    respond(422, false, 'Mesajınız en az 10, en fazla 4000 karakter olmalıdır.');
}

$allowedSubjects = [
    'Genel bilgi',
    'Proje ve planlama',
    'İnşaat ve taahhüt',
    'Tadilat ve yenileme',
    'Diğer'
];
if (!in_array($subject, $allowedSubjects, true)) {
    $subject = 'Genel bilgi';
}

// Keep a small per-session send limit to discourage repeated automated requests.
if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}
$now = time();
$recent = $_SESSION['miryapi_contact_times'] ?? [];
$recent = array_values(array_filter($recent, static fn($stamp) => is_int($stamp) && ($now - $stamp) < 600));
if (count($recent) >= 4) {
    respond(429, false, 'Kısa sürede çok fazla mesaj gönderildi. Lütfen biraz sonra tekrar deneyin.');
}
$recent[] = $now;
$_SESSION['miryapi_contact_times'] = $recent;
if (session_status() === PHP_SESSION_ACTIVE) {
    session_write_close();
}

$encodedSubject = '=?UTF-8?B?' . base64_encode('Web sitesi iletişim formu — ' . $subject) . '?=';
$body = "MİR YAPI İNŞAAT web sitesi üzerinden yeni bir mesaj alındı.\n\n"
      . "Ad Soyad: {$name}\n"
      . "Telefon: {$phone}\n"
      . ($email !== '' ? "E-posta: {$email}\n" : '')
      . "Konu: {$subject}\n\n"
      . "Mesaj:\n{$message}\n\n"
      . "Tarih: " . date('d.m.Y H:i:s') . "\n";

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'From: =?UTF-8?B?' . base64_encode(MIRYAPI_BRAND_NAME) . '?= <' . MIRYAPI_FROM_EMAIL . '>',
    'Reply-To: ' . ($email !== '' ? $email : MIRYAPI_FROM_EMAIL),
    'X-Mailer: PHP/' . PHP_VERSION
];

$headerString = implode("\r\n", $headers);
// -f sets the envelope sender: many hosts (cPanel/Plesk) only deliver or avoid spam folders when it matches the domain.
$sent = @mail(MIRYAPI_TO_EMAIL, $encodedSubject, $body, $headerString, '-f' . MIRYAPI_FROM_EMAIL);
if (!$sent) {
    $sent = @mail(MIRYAPI_TO_EMAIL, $encodedSubject, $body, $headerString);
}

if (!$sent) {
    error_log('[miryapi contact] mail() returned false for message from ' . $name);
    respond(500, false, 'Sunucu e-posta gönderimini tamamlayamadı. Hosting sağlayıcınızın PHP mail ayarlarını kontrol edin.');
}

respond(200, true, 'Mesajınız başarıyla gönderildi. İlginiz için teşekkür ederiz.');
