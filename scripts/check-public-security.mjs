import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const paths = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const secretPatterns = [
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/],
  ['cloud credential', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bsk_live_[A-Za-z0-9]{16,}\b|\bxox[baprs]-[A-Za-z0-9-]{20,}\b/],
  ['JWT', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{12,}\b/],
  ['URL credentials', /https?:\/\/[^\s/:@]+:[^\s/@]+@/]
];
const adminDetails = /\[removed]\b|\[removed]\b|CR_V8_GITHUB_(?:OWNERS|EDITORS|CLIENT_SECRET)|[removed]|CR_ADMIN_(?:USER|PASSWORD)/i;
const problems = [];

for (const path of paths) {
  if (/(^|\/)\.env(?:\..*)?$|(^|\/)\.dev\.vars(?:\..*)?$|\.(?:pem|key|p12|pfx)$/i.test(path) && !/\.env\.(?:example|sample)$/i.test(path)) {
    problems.push(`${path}: local credential file`);
  }
  if (/^docs\/(?:.*\/)?admin[^/]*\.md$/i.test(path)) problems.push(`${path}: private administration documentation`);
  if (/\.(?:png|jpe?g|gif|webp|ico|woff2?|ttf|zip|gz|pdf|avif|mp[34])$/i.test(path)) continue;
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > 8 * 1024 * 1024) continue;
  const bytes = readFileSync(path);
  if (bytes.includes(0)) continue;
  const content = bytes.toString('utf8');
  for (const [label, pattern] of secretPatterns) {
    if (pattern.test(content)) problems.push(`${path}: possible ${label}`);
  }
  if (/\.md$/i.test(path) && adminDetails.test(content)) problems.push(`${path}: administrative access details in public documentation`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Public security checks passed.');
}
