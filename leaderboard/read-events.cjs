const {privateDecrypt,createPrivateKey,createPublicKey}=require('node:crypto');
const {readFileSync,lstatSync}=require('node:fs');
const {keyFile}=require('./private.cjs');

function readKey(){
  const st=lstatSync(keyFile);
  if (!st.isFile() || st.uid!==process.getuid() || (st.mode&0o077))
    throw Error('The analytics key must be a private, owner-only file.');
  const key=createPrivateKey(readFileSync(keyFile));
  const {n}=createPublicKey(key).export({format:'jwk'});
  if (!readFileSync(require.resolve('../docs/analytics-public.js'),'utf8').includes(n))
    throw Error('This Mac does not have the matching report key.');
  return key;
}

// Validate untrusted events locally. Only known values and numbers enter the report.
function increments(data) {
  if (!data || typeof data !== 'object') return;
  const {event, frequency} = data;
  if (event === 'visit' || event === 'start') {
    if (!['new','returning','repeat','unknown'].includes(frequency)) return;
    const daily = Number(frequency === 'new' || frequency === 'returning');
    const first = Number(frequency === 'new');
    if (event === 'visit') return {visits:1, visitors:daily, new_visitors:first};
    if (typeof data.replay !== 'boolean') return;
    return {rounds:1, playing_visits:Number(!data.replay), players:daily, new_players:first};
  }
  if (event === 'finish') {
    const {served,bonus,seconds} = data;
    if (![served,bonus,seconds].every(Number.isInteger) || seconds < 0 || seconds > 86400 ||
        served < 0 || served > seconds || bonus < 0 || bonus > served*100) return;
    const points=served*1000+bonus;
    return {finished:1,orders:served,points,seconds};
  }
  if (event === 'board') return {board_views:1};
  if (event === 'save') return {saves:1};
}


function decode(key,payload){
  try {
    const clear=privateDecrypt({key,oaepHash:'sha256'},Buffer.from(payload,'base64'));
    const data=JSON.parse(clear.toString('utf8'));
    if (typeof data?.day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.day) ||
        new Date(data.day).toISOString().slice(0,10)!==data.day) return;
    const delta=increments(data);
    if (delta) return {day:data.day,delta};
  } catch { /* An invalid or foreign ciphertext contributes no counts. */ }
}
module.exports={readKey,decode};
