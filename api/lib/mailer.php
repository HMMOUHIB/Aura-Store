<?php
/* =====================================================================
   Outgoing email (verification and reset codes) through PHPMailer.
   SMTP credentials come from .env — never from source code:
     MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM, MAIL_FROM_NAME
   Set MAIL_ENABLED=false to run without email: accounts are then created
   without a code, and password reset by email is switched off.
   On hosts that block SMTP ports (Render's free tier), set BREVO_API_KEY
   instead: the same email then goes out through Brevo's HTTPS API, from
   MAIL_FROM (a sender verified in Brevo).
   ===================================================================== */

use PHPMailer\PHPMailer\PHPMailer;

function mail_enabled(): bool
{
    if (env('MAIL_ENABLED', 'true') === 'false') return false;
    return env('BREVO_API_KEY') || (env('MAIL_USERNAME') && env('MAIL_PASSWORD'));
}

/**
 * Sends a six-digit code. Returns true when the SMTP server accepted it.
 * The email is Hamzaoui Mouhib's original AURA STORE design (from login/sign-up.php and
 * RESET_PASS/forgot-password.php before the rebuild), kept as he wrote it.
 */
function send_code_email(string $to, string $name, string $code, string $purpose): bool
{
    if (!mail_enabled()) return false;
    $subjects = ['verify' => 'AURA STORE — Verification Code', 'reset' => 'AURA STORE — Reset Code'];
    $text = "Hello {$name}, your AURA STORE code is: {$code} — expires in 10 minutes.";
    if (env('BREVO_API_KEY')) return send_via_brevo($to, $name, $subjects[$purpose], code_email_html($name, $code, $purpose), $text);

    require_once AURA_ROOT . '/vendor/autoload.php';

    $mail = new PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->Host = env('MAIL_HOST', 'smtp.gmail.com');
        $mail->Port = (int)env('MAIL_PORT', '587');
        $mail->SMTPAuth = true;
        $mail->Username = env('MAIL_USERNAME');
        $mail->Password = env('MAIL_PASSWORD');
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->CharSet = 'UTF-8';
        $mail->Timeout = 15;
        $mail->setFrom(env('MAIL_FROM', env('MAIL_USERNAME')), env('MAIL_FROM_NAME', 'Aura Store'));
        $mail->addAddress($to, $name);
        $mail->isHTML(true);
        $mail->Subject = $subjects[$purpose];
        $mail->Body = code_email_html($name, $code, $purpose);
        $mail->AltBody = $text;
        $mail->send();
        return true;
    } catch (Throwable $e) {
        error_log('[aura mail] ' . $mail->ErrorInfo);
        return false;
    }
}

/** The same email through Brevo's transactional API (HTTPS, port 443). */
function send_via_brevo(string $to, string $name, string $subject, string $html, string $text): bool
{
    $payload = [
        'sender' => ['email' => env('MAIL_FROM', (string)env('MAIL_USERNAME')), 'name' => env('MAIL_FROM_NAME', 'Aura Store')],
        'to' => [['email' => $to, 'name' => $name]],
        'subject' => $subject,
        'htmlContent' => $html,
        'textContent' => $text,
    ];
    $ch = curl_init('https://api.brevo.com/v3/smtp/email');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => ['api-key: ' . env('BREVO_API_KEY'), 'Content-Type: application/json', 'Accept: application/json'],
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
    ]);
    $body = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($status >= 200 && $status < 300) return true;
    error_log("[aura mail] brevo HTTP $status: " . mb_substr((string)$body, 0, 300));
    return false;
}

/** The code email's HTML: Hamzaoui Mouhib's original AURA STORE template. */
function code_email_html(string $name, string $code, string $purpose): string
{
    $titles = ['verify' => 'EMAIL VERIFICATION', 'reset' => 'PASSWORD RESET'];
    $lines = [
        'verify' => 'Enter it on the verification page to activate your account.',
        'reset' => 'Enter it on the reset page to choose a new password.',
    ];
    $footers = [
        'verify' => "If you didn't create an account with AURA STORE, ignore this email.",
        'reset' => "If you didn't ask to reset your password, ignore this email.",
    ];
    $who = htmlspecialchars($name !== '' ? $name : 'there');
    return <<<HTML
<!DOCTYPE html>
<html>
<head>
  <meta charset='UTF-8'>
  <style>
    body { margin:0; padding:40px 20px; background:#060608; font-family:monospace; }
    .box {
      max-width:420px; margin:auto; padding:40px 35px;
      background:rgba(15,15,25,0.95);
      border:1px solid rgba(191,90,242,0.3);
      border-radius:16px; text-align:center; color:#fff;
      box-shadow:0 0 40px rgba(191,90,242,0.1);
    }
    .logo { font-size:26px; letter-spacing:4px; font-weight:700; margin-bottom:6px; }
    .logo span { color:#bf5af2; }
    .subtitle { font-size:11px; letter-spacing:3px; opacity:0.4; margin-bottom:28px; }
    .hi { font-size:13px; opacity:0.7; margin-bottom:18px; }
    .otp {
      display:inline-block; font-size:44px; letter-spacing:14px;
      padding:16px 28px; margin:10px 0;
      background:rgba(10,10,14,0.9);
      border:1px solid #bf5af2; color:#ff2d55; font-weight:700;
      border-radius:12px; box-shadow:0 0 24px rgba(255,45,85,0.2);
    }
    .expire { font-size:11px; opacity:0.55; margin-top:18px; line-height:1.7; }
    .divider { margin:24px 0; height:1px; background:linear-gradient(to right,transparent,#bf5af2,transparent); opacity:0.4; }
    .footer { font-size:10px; opacity:0.35; }
  </style>
</head>
<body>
  <div class='box'>
    <div class='logo'><span>AURA</span> STORE</div>
    <div class='subtitle'>{$titles[$purpose]}</div>
    <div class='hi'>Hello, <strong>{$who}</strong> — your code is:</div>
    <div class='otp'>{$code}</div>
    <div class='expire'>
      This code expires in <strong>10 minutes</strong>.<br>
      {$lines[$purpose]}
    </div>
    <div class='divider'></div>
    <div class='footer'>
      {$footers[$purpose]}
    </div>
  </div>
</body>
</html>
HTML;
}
