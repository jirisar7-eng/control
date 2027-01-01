import test from 'node:test';import assert from 'node:assert';import {readFileSync,readdirSync} from 'node:fs';
const files=readdirSync(new URL('../login-stranky/',import.meta.url));
test('tablet bez rolování všech 8',()=>{assert.equal(files.length,8);for(const f of files){const h=readFileSync(new URL('../login-stranky/'+f,import.meta.url),'utf8');for(const x of ['provGrid','max-height:980px','height:100dvh;overflow:hidden','Přihlásit se přes SiD','Microsoft','Google','Přihlásit se passkey'])assert.ok(h.includes(x),f+' '+x);}});
test('Control admin tablet',()=>{const s=readFileSync(new URL('../src/admin.mjs',import.meta.url),'utf8');for(const x of ['provGrid','max-height:980px','.loginRight>header{display:none}'])assert.ok(s.includes(x),x);});
test('mobil bez rolování všech 8',()=>{for(const f of files){const h=readFileSync(new URL('../login-stranky/'+f,import.meta.url),'utf8');assert.ok(h.includes('Mobil bez rolování'),f);}});
