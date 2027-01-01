import test from 'node:test';import assert from 'node:assert';import {readFileSync} from 'node:fs';
const admin=readFileSync(new URL('../src/admin.mjs',import.meta.url),'utf8');
const server=readFileSync(new URL('../src/server.mjs',import.meta.url),'utf8');
test('login 1:1 + passkey + poskytovatelé',()=>{for(const x of ['loginLeft','Synthesis Control','řízení všeho','Přihlásit se přes SiD','Microsoft','Google','passkeyBtn'])assert.ok(admin.includes(x),x);for(const x of ['/v1/id/passkey/options','/v1/id/passkey/verify','verifyWebAuthnAssertion','prihlaseni'])assert.ok(server.includes(x),x);});
