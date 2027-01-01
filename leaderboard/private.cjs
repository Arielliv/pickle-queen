// This directory lives outside the repository and every published path.
const {join}=require('node:path');
const {homedir}=require('node:os');
const {chmodSync,lstatSync,mkdirSync,existsSync,writeFileSync,renameSync}=require('node:fs');
const {randomUUID}=require('node:crypto');
const root=join(homedir(),'Library','Application Support','Pickle Queen');
function ownerDir(dir) {
  if (!existsSync(dir)) mkdirSync(dir,{mode:0o700,recursive:true});
  const info=lstatSync(dir);
  if (!info.isDirectory() || info.uid!==process.getuid()) throw Error('Expected an owner-controlled folder');
  chmodSync(dir,0o700);
  return dir;
}
function snapshot(dir,name,text) {
  const tmp=join(dir,randomUUID()+'.tmp');
  writeFileSync(tmp,text,{flag:'wx',mode:0o600});
  renameSync(tmp,join(dir,name));
}
module.exports={root,ownerDir,snapshot,keyFile:join(root,'analytics.pem')};
