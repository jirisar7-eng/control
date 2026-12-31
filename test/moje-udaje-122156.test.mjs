import test from "node:test"; import assert from "node:assert";
import fs from "node:fs";
const server=fs.readFileSync("src/server.mjs","utf8");
const rules=fs.readFileSync("src/pravidla-prace.mjs","utf8");
test("moje-udaje endpointy jen vlastni",()=>{
 assert.match(server,/moje-udaje/); assert.match(server,/colleague_name !== person/);
 assert.match(server,/own_credentials_reveal/); assert.match(server,/CTRL-UI-7068/);
 assert.match(rules,/vlastni-udaje-ai-z-trezoru/);
});
