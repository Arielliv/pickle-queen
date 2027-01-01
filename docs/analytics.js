// Send counts only. The last-seen dates stay on this browser.
import {api} from './api.js';
import publicKey from './analytics-public.js';

function usage() {
  if (!globalThis.crypto?.subtle) return;
  const key = crypto.subtle.importKey('jwk',publicKey,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
  const calendar = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'});
  let visited = false, played = false;

  function frequency(kind) {
    try {
      const key = 'pickle-last-'+kind;
      const today = calendar.format(new Date());
      const last = localStorage.getItem(key);
      if (last === today) return 'repeat';
      localStorage.setItem(key,today);
      return last ? 'returning' : 'new';
    } catch {
      return 'unknown';
    }
  }

  async function send(event, fields) {
    // Every event is independently sealed before it reaches the shared account.
    try {
      const bytes = new TextEncoder().encode(JSON.stringify({day:calendar.format(new Date()),event,...fields}));
      const sealed = await crypto.subtle.encrypt({name:'RSA-OAEP'},await key,bytes);
      await fetch(api+'/events',{
        method:'POST',body:btoa(String.fromCharCode(...new Uint8Array(sealed))),
        keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'
      });
    } catch { /* Never fall back to sending plaintext. */ }
  }

  function visit() {
    if (visited || document.hidden) return;
    visited = true;
    send('visit',{frequency:frequency('visit')});
  }
  document.addEventListener('visibilitychange',visit);
  visit();
  document.querySelector('#bar').addEventListener('roundstart',()=>{
    visit();
    send('start',{frequency:frequency('play'),replay:played});
    played = true;
  });
  document.querySelector('#results').addEventListener('roundend',({detail})=>{
    const {served,bonus,seconds} = detail;
    send('finish',{served,bonus,seconds});
  });
  for (const button of document.querySelectorAll('.standings')) {
    button.addEventListener('click',()=>send('board'));
  }
  document.querySelector('#scoreForm').addEventListener('scoresaved',()=>send('save'));
}

usage();
