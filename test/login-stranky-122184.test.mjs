import test from 'node:test';import assert from 'node:assert';import {readFileSync,readdirSync} from 'node:fs';
const files=readdirSync(new URL('../login-stranky/',import.meta.url));
test('8 login stránek',()=>assert.equal(files.length,8));
for(const f of files){const h=readFileSync(new URL('../login-stranky/'+f,import.meta.url),'utf8');
 test(f,()=>{for(const x of ['Přihlášení','E-mail / Uživatel','Heslo','Přihlásit se přes SiD','Microsoft','Google','Přihlásit se passkey','/v1/id/passkey/options','@media(max-width:820px)','ONLINE'])assert.ok(h.includes(x),x);assert.ok(!h.includes('token'));});}
test('GitHub jen CMS',()=>{assert.ok(readFileSync(new URL('../login-stranky/cms-login.html',import.meta.url),'utf8').includes('GitHub'));for(const f of files.filter(x=>x!=='cms-login.html'))assert.ok(!readFileSync(new URL('../login-stranky/'+f,import.meta.url),'utf8').includes('> GitHub'));});
