// Signs the release APK: node android/sign.mjs <unsigned.apk> <signed.apk>. Needs openssl, no Android tools.
// GitHub builds the unsigned file. The key stays on the owner's computer (~/.numlab-gamma-keys). Android accepts an update
// only when it is signed with the same key, so back the folder up and never commit it.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [from, to] = process.argv.slice(2); if (!to) { console.error('Usage: node android/sign.mjs <unsigned.apk> <signed.apk>'); process.exit(1); }
const dir = process.env.NUMLAB_KEYS || path.join(os.homedir(), '.numlab-gamma-keys'), keyFile = path.join(dir, 'android.key.pem'), certFile = path.join(dir, 'android.cert.pem');
if (!fs.existsSync(keyFile)) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 3072, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  fs.writeFileSync(keyFile, privateKey, { mode: 0o600, flag: 'wx' }); execFileSync('openssl', ['req', '-new', '-x509', '-key', keyFile, '-sha256', '-days', '12000', '-subj', '/CN=NumLab Gamma', '-out', certFile]);
  console.log(`Made a new signing key in ${dir}. Back it up.`);
}
const key = crypto.createPrivateKey(fs.readFileSync(keyFile)), cert = new crypto.X509Certificate(fs.readFileSync(certFile));

// APK Signature Scheme v2: https://source.android.com/docs/security/features/apksigning/v2
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; }, u64 = n => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
const lp = (...b) => { const d = Buffer.concat(b); return Buffer.concat([u32(d.length), d]); }, sha = (...b) => { const h = crypto.createHash('sha256'); b.forEach(x => h.update(x)); return h.digest(); };
const apk = fs.readFileSync(from); let end = apk.length - 22; while (end >= 0 && apk.readUInt32LE(end) !== 0x06054b50) end--;
if (end < 0) throw Error('Not an APK.'); const dirAt = apk.readUInt32LE(end + 16);
if (apk.subarray(dirAt - 16, dirAt).toString() === 'APK Sig Block 42') throw Error('This APK is signed already.');
const parts = [apk.subarray(0, dirAt), apk.subarray(dirAt, end), apk.subarray(end)], MB = 1 << 20, chunks = [];
for (const p of parts) for (let i = 0; i < p.length; i += MB) { const c = p.subarray(i, i + MB); chunks.push(sha(Buffer.from([0xa5]), u32(c.length), c)); }
const digest = sha(Buffer.from([0x5a]), u32(chunks.length), ...chunks), RSA = u32(0x0103); // RSA PKCS#1 v1.5 with SHA-256
const signed = Buffer.concat([lp(lp(RSA, lp(digest))), lp(lp(cert.raw)), lp()]);
const signer = lp(lp(signed), lp(lp(RSA, lp(crypto.sign('sha256', signed, key)))), lp(cert.publicKey.export({ type: 'spki', format: 'der' })));
const value = lp(signer), pair = Buffer.concat([u64(value.length + 4), u32(0x7109871a), value]), size = u64(pair.length + 24);
const block = Buffer.concat([size, pair, size, Buffer.from('APK Sig Block 42')]), tail = Buffer.from(parts[2]); tail.writeUInt32LE(dirAt + block.length, 16);
fs.writeFileSync(to, Buffer.concat([parts[0], block, parts[1], tail])); console.log('Signed. Certificate SHA-256: ' + sha(cert.raw).toString('hex'));
