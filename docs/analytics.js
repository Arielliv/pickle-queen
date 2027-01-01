// Send counts only. The last-seen dates stay on this browser.
import {api} from './api.js';

function usage() {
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

  function send(event, fields) {
    // A small, simple POST needs no preflight and never blocks gameplay.
    fetch(api+'/events',{
      method:'POST',body:JSON.stringify({event,...fields}),
      keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'
    }).catch(()=>{});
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
