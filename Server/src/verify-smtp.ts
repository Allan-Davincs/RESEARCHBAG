import { MailService } from './mail.js';

const mail = new MailService();
if (!mail.isConfigured()) {
  console.error('SMTP is not configured. Replace the SMTP_USER and SMTP_PASS placeholders in Server/.env.');
  process.exitCode = 1;
} else {
  mail.verify()
    .then(() => { console.log('SMTP connection and authentication succeeded. No email was sent.'); })
    .catch(error => {
      const failure = error as { code?: string; command?: string; message?: string };
      const message = failure.message ?? '';
      const kind = /self.signed/i.test(message) ? 'untrusted certificate' : /unable to verify|issuer|certificate chain/i.test(message) ? 'certificate chain'
        : /certificate has expired/i.test(message) ? 'expired certificate' : /hostname|altname/i.test(message) ? 'certificate hostname'
        : /greeting/i.test(message) ? 'SMTP greeting' : /timeout|timed out/i.test(message) ? 'timeout'
        : /certificate|tls|ssl/i.test(message) ? 'TLS handshake' : /authentication|credentials|password/i.test(message) ? 'authentication' : 'connection';
      console.error(`SMTP verification failed (${failure.code ?? 'UNKNOWN'}, ${failure.command ?? 'unknown step'}, ${kind}). No email was sent.`);
      process.exitCode = 1;
    });
}
