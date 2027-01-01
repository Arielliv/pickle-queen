// One-time setup on the report owner's Mac. Never overwrite an existing key.
const {generateKeyPairSync}=require('node:crypto');
const {writeFileSync,existsSync}=require('node:fs');
const {join}=require('node:path');
const {root,ownerDir,keyFile}=require('./private.cjs');
const output=join(__dirname,'../docs/analytics-public.js');
if (existsSync(output)||existsSync(keyFile)) throw Error('Analytics keys already configured');
ownerDir(root);
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:3072});
writeFileSync(keyFile,privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600,flag:'wx'});
writeFileSync(output,'// Encryption only. The private key never leaves the owner’s Mac.\nexport default '+
  JSON.stringify(publicKey.export({format:'jwk'}))+';\n',{flag:'wx'});
