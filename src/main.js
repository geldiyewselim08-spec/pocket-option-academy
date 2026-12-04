import { createClient } from '@supabase/supabase-js';
import { Room, RoomEvent, Track } from 'livekit-client';
import './style.css';

const CONFIG = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  academyDomain: 'academy.local'
};

const app = document.querySelector('#app');
let supabase = null;
let currentProfile = null;
let liveRoom = null;

const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usernameEmail = username => { const value = username.trim().toLowerCase(); return value.includes('@') ? value : `${value}@${CONFIG.academyDomain}`; };
const initials = name => (name || 'PO').split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();

function shell(content) {
  app.innerHTML = `<div class="app-shell">
    <header class="topbar"><a class="brand" href="#"><span class="brand-icon">PO</span><span>POCKET OPTION <b>ACADEMY</b><small>PRIVATE TRADING CLASSROOM</small></span></a>
    <div class="top-actions"><span class="live-pill"><i></i> PRIVATE ACADEMY</span>${currentProfile ? `<button class="btn ghost small" id="logout">Çykmak</button>` : ''}</div></header>
    ${content}
    <footer>POCKET OPTION ACADEMY <span>Okuw maksatly DEMO tejribe</span></footer>
  </div>`;
  document.querySelector('#logout')?.addEventListener('click', logout);
}

function showLogin(message='') {
  currentProfile = null;
  shell(`<main class="login-layout">
    <section class="hero-panel"><div class="orb orb-a"></div><div class="orb orb-b"></div>
      <div class="eyebrow"><span></span> PRIVATE ONLINE EDUCATION</div>
      <h1>Öwren. Synag et.<br><em>Ösüş gazan.</em></h1>
      <p>Pocket Option DEMO tejribesi üçin şahsy online okuw otagy. Sapaklara diňe mugallymyň beren hasaby bilen girip bolýar.</p>
      <div class="hero-stats"><div><b>05</b><small>Okuwçy ýeri</small></div><div><b>LIVE</b><small>Göni sapak</small></div><div><b>DEMO</b><small>Diňe türgenleşik</small></div></div>
      <div class="chart-art"><div class="chart-label">ACADEMY · LEARNING MODE</div><div class="candles">${Array.from({length:22},(_,i)=>`<i style="height:${20+((i*37)%85)}px;--n:${i}"></i>`).join('')}</div><div class="chart-line"></div></div>
    </section>
    <section class="login-card"><div class="card-symbol">✦</div><div class="eyebrow">HOŞ GELDIŇIZ</div><h2>Hasabyňa gir</h2><p class="muted">Login adyňyzy ýa-da email salgyňyzy we parolyňyzy giriziň.</p>
      ${message ? `<div class="notice error">${esc(message)}</div>` : ''}
      <form id="login-form"><label>LOGIN ADY</label><input name="username" autocomplete="username" placeholder="admin ýa-da email salgy" required />
      <label>PAROL</label><input name="password" type="password" autocomplete="current-password" placeholder="Parolyňyzy giriziň" required />
      <button class="btn primary full" type="submit">Ulgama gir <span>→</span></button></form>
      <div class="secure-note">♢ Şahsy we goragly okuw meýdançasy</div>
    </section>
  </main>`);
  document.querySelector('#login-form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!supabase) return showLogin('Ilki Supabase sazlamalaryny goşmaly. README faýlyna serediň.');
    const fd = new FormData(e.currentTarget);
    const username = String(fd.get('username')).trim();
    const password = String(fd.get('password'));
    let data, error;
    if (username.includes('@')) {
      ({ data, error } = await supabase.auth.signInWithPassword({ email: username.toLowerCase(), password }));
    } else {
      try {
        const response = await fetch('/.netlify/functions/student-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const result = await response.json();
        if (!response.ok || !result.session) return showLogin(result.error || 'Login ýa-da parol nädogry, ýa-da hasap işjeň däl.');
        const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
          access_token: result.session.access_token,
          refresh_token: result.session.refresh_token
        });
        data = sessionData;
        error = sessionError;
      } catch {
        return showLogin('Serwer bilen baglanyşyk ýok. Birazdan gaýtadan synanyşyň.');
      }
    }
    if (error || !data?.user) return showLogin('Login ýa-da parol nädogry, ýa-da hasap işjeň däl.');
    await loadProfile(data.user);
  });
}

async function loadProfile(user) {
  const { data, error } = await supabase.from('profiles').select('id, username, display_name, role, active').eq('id', user.id).single();
  if (error || !data || !data.active) {
    await supabase.auth.signOut();
    return showLogin('Hasap tapylmady ýa-da wagtlaýyn ýapylan.');
  }
  currentProfile = data;
  if (data.role === 'admin') return showAdmin();
  showStudent();
}

async function logout() {
  if (liveRoom) await leaveLive();
  await supabase?.auth.signOut();
  showLogin();
}

function showAdmin() {
  shell(`<main class="dashboard">
    <div class="welcome-row"><div><div class="eyebrow">ADMIN CONTROL CENTER</div><h1>Hoş geldiň, <em>${esc(currentProfile.display_name || 'Mugallym')}</em></h1><p class="muted">Okuw otagyňy we okuwçylaryňy şu ýerden dolandyr.</p></div><div class="avatar">${initials(currentProfile.display_name)}</div></div>
    <div class="stats-grid"><div class="stat-card"><small>Okuwçy hasaplary</small><b id="student-count">—</b><span>Şahsy giriş</span></div><div class="stat-card"><small>Okuw otagy</small><b>LIVE</b><span>Göni wideo sapak</span></div><div class="stat-card"><small>Okuw tertibi</small><b>DEMO</b><span>Diňe türgenleşik</span></div></div>
    <div class="content-grid"><section class="panel"><div class="panel-head"><div><div class="eyebrow">PRIVATE ACCESS</div><h2>Okuwçy hasaplary</h2></div><button class="btn primary small" id="add-student">＋ Okuwçy goş</button></div><div id="students-list" class="student-list"><div class="muted">Ýüklenýär...</div></div></section>
    <section class="panel live-panel"><div class="eyebrow">VIRTUAL CLASSROOM</div><h2>Göni sapak</h2><p class="muted">Okuwçylaryň bilen bir otagda ses we wideo arkaly duşuş.</p><div class="live-preview"><div class="pulse"></div><span>LIVE ROOM</span></div><button class="btn primary full" id="start-live">LIVE sapagy başlat</button><div class="tiny-note">Sapaga gireniňde okuwçylar hem goşulyp biler.</div></section></div>
    <section class="panel room-panel"><div class="panel-head"><div><div class="eyebrow">CLASSROOM</div><h2>Wideo otagy</h2></div><span class="muted" id="room-status">Sapak başlanmady</span></div><div id="video-grid" class="video-grid"><div class="empty-video">LIVE sapak başlananda wideo şu ýerde görkeziler.</div></div><div class="room-controls" id="room-controls" hidden><button class="btn ghost" id="mic-toggle">Mikrofon</button><button class="btn ghost" id="camera-toggle">Kamera</button><button class="btn danger" id="end-live">Sapagy tamamla</button></div></section>
    </main>`);
  document.querySelector('#add-student').addEventListener('click', openStudentModal);
  document.querySelector('#start-live').addEventListener('click', () => joinLive(true));
  loadStudents();
}

async function loadStudents() {
  const { data, error } = await supabase.from('profiles').select('id, username, display_name, active, created_at').eq('role','student').order('created_at');
  if (error) { document.querySelector('#students-list').textContent = 'Okuwçylar ýüklenmedi. RLS sazlamasyny barlaň.'; return; }
  document.querySelector('#student-count').textContent = data.length;
  document.querySelector('#students-list').innerHTML = data.length ? data.map(s=>`<div class="student-row"><div class="avatar mini">${initials(s.display_name || s.username)}</div><div class="student-info"><b>${esc(s.display_name || s.username)}</b><small>@${esc(s.username)}</small></div><span class="status ${s.active?'on':'off'}">${s.active?'Işjeň':'Ýapyk'}</span><button class="btn ghost tiny" data-toggle="${s.id}" data-active="${s.active}">${s.active?'Ýap':'Aç'}</button></div>`).join('') : '<div class="empty-state">Entäk okuwçy goşulmady.</div>';
  document.querySelectorAll('[data-toggle]').forEach(btn=>btn.addEventListener('click',()=>toggleStudent(btn.dataset.toggle, btn.dataset.active === 'true')));
}

async function toggleStudent(id, active) {
  const { error } = await supabase.from('profiles').update({active:!active}).eq('id',id);
  if (error) alert('Hasabyň ýagdaýy üýtgedilmedi.');
  else loadStudents();
}

function openStudentModal() {
  const modal = document.createElement('div');
  modal.className='modal-backdrop';
  modal.innerHTML=`<form class="modal" id="student-form"><button type="button" class="modal-x" id="modal-close">×</button><div class="eyebrow">NEW STUDENT ACCOUNT</div><h2>Okuwçy goş</h2><p class="muted">Login we wagtlaýyn paroly özüň belläp ber.</p><label>ADY</label><input name="display_name" placeholder="Okuwçynyň ady" required/><label>LOGIN</label><input name="username" placeholder="okuwçy1" pattern="[A-Za-z0-9._-]{3,24}" required/><label>WAGTLAÝYN PAROL</label><input name="password" type="text" minlength="8" placeholder="Iň azyndan 8 nyşan" required/><div class="notice">Paroly okuwça aýratyn we howpsuz usul bilen ýetir.</div><button class="btn primary full">Hasap döret</button><div id="modal-error" class="notice error" hidden></div></form>`;
  document.body.append(modal);
  modal.querySelector('#modal-close').onclick=()=>modal.remove();
  modal.addEventListener('click',e=>{if(e.target===modal)modal.remove()});
  modal.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget);
    const payload=Object.fromEntries(fd.entries());
    const {data:{session}}=await supabase.auth.getSession();
    const res=await fetch('/.netlify/functions/admin-create-student',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.access_token}`},body:JSON.stringify(payload)});
    const result=await res.json();
    if(!res.ok){const el=modal.querySelector('#modal-error');el.hidden=false;el.textContent=result.error||'Hasap döredilmedi.';return;}
    modal.remove();loadStudents();alert(`Okuwçy hasaby döredildi: ${payload.username}`);
  });
}

function showStudent() {
  shell(`<main class="dashboard student-dashboard"><div class="welcome-row"><div><div class="eyebrow">STUDENT PORTAL</div><h1>Hoş geldiň, <em>${esc(currentProfile.display_name || currentProfile.username)}</em></h1><p class="muted">Şahsy okuw meýdançaňa hoş geldiň.</p></div><div class="avatar">${initials(currentProfile.display_name || currentProfile.username)}</div></div>
    <div class="student-banner"><div><div class="eyebrow">YOUR TRAINING MODE</div><h2>DEMO PRACTICE</h2><p>Hakyky pul ulanmazdan öwren we türgenleş.</p></div><div class="demo-icon">◈</div></div>
    <div class="content-grid"><section class="panel live-panel"><div class="eyebrow">LIVE CLASSROOM</div><h2>Mugallymyň sapagy</h2><p class="muted">Mugallym LIVE sapagy başlanda şu ýere goşul.</p><div class="live-preview"><div class="pulse"></div><span>CLASSROOM</span></div><button class="btn primary full" id="join-live">LIVE sapaga goşul</button></section>
    <section class="panel"><div class="eyebrow">PRACTICE CHECKLIST</div><h2>Okuwa taýýarlyk</h2><ul class="check-list"><li>Internet birikmesini barla</li><li>Ses we mikrofony taýýarla</li><li>Pocket Option DEMO hasabyňa gir</li><li>Diňe DEMO balansyny ulan</li></ul><div class="notice">Pocket Option aýratyn penjirede açylýar. Hasabyňyzyň parolyny akademiýa bilen paýlaşmaň.</div></section></div>
    <section class="panel room-panel"><div class="panel-head"><div><div class="eyebrow">CLASSROOM</div><h2>Wideo otagy</h2></div><span class="muted" id="room-status">Sapak garaşylýar</span></div><div id="video-grid" class="video-grid"><div class="empty-video">Mugallym sapagy başlanda goşulyň.</div></div><div class="room-controls" id="room-controls" hidden><button class="btn ghost" id="mic-toggle">Mikrofon</button><button class="btn ghost" id="camera-toggle">Kamera</button><button class="btn danger" id="leave-live">Otagdan çyk</button></div></section>
    <section class="panel"><div class="eyebrow">DEMO PLATFORM</div><h2>Öz DEMO hasabyň bilen türgenleş</h2><p class="muted">Pocket Option-y täze penjirede aç. Akademiýa seniň söwda hasabyňy görmeýär we dolandyrmaýar.</p><a class="btn secondary full" href="https://pocketoption.com/" target="_blank" rel="noopener">Pocket Option aç ↗</a></section></main>`);
  document.querySelector('#join-live').addEventListener('click',()=>joinLive(false));
}

async function joinLive(isAdmin) {
  try {
    const {data:{session}}=await supabase.auth.getSession();
    const res=await fetch('/.netlify/functions/livekit-token',{method:'POST',headers:{'Authorization':`Bearer ${session.access_token}`}});
    const result=await res.json();
    if(!res.ok) throw new Error(result.error||'LIVE otaga birikdirip bolmady.');
    liveRoom=new Room({adaptiveStream:true,dynacast:true});
    liveRoom.on(RoomEvent.TrackSubscribed,(track,publication,participant)=>attachTrack(track,participant));
    liveRoom.on(RoomEvent.TrackUnsubscribed,(track)=>track.detach().forEach(el=>el.remove()));
    liveRoom.on(RoomEvent.ParticipantDisconnected,()=>{});
    await liveRoom.connect(result.url,result.token);
    if(isAdmin) await liveRoom.localParticipant.enableCameraAndMicrophone();
    document.querySelector('#room-status').textContent='LIVE — birikdirildi';
    document.querySelector('#room-controls').hidden=false;
    document.querySelector('#start-live')?.setAttribute('disabled','true');
    document.querySelector('#mic-toggle').onclick=async()=>{const enabled=liveRoom.localParticipant.isMicrophoneEnabled;await liveRoom.localParticipant.setMicrophoneEnabled(!enabled);};
    document.querySelector('#camera-toggle').onclick=async()=>{const enabled=liveRoom.localParticipant.isCameraEnabled;await liveRoom.localParticipant.setCameraEnabled(!enabled);};
    const end=document.querySelector('#end-live'); if(end) end.onclick=leaveLive;
    const leave=document.querySelector('#leave-live'); if(leave) leave.onclick=leaveLive;
    for(const p of liveRoom.remoteParticipants.values()) for(const pub of p.trackPublications.values()) if(pub.track) attachTrack(pub.track,p);
  } catch(err) { alert(err.message); }
}

function attachTrack(track, participant) {
  const grid=document.querySelector('#video-grid'); if(!grid)return;
  grid.querySelector('.empty-video')?.remove();
  const id=`participant-${participant.identity.replace(/[^a-z0-9_-]/gi,'')}`;
  let tile=document.getElementById(id);
  if(!tile){tile=document.createElement('div');tile.className='video-tile';tile.id=id;tile.innerHTML=`<div class="video-name">${esc(participant.name||participant.identity)}</div>`;grid.append(tile);}
  const el=track.attach();
  if(track.kind===Track.Kind.Video){el.className='remote-video';tile.prepend(el);}else{el.autoplay=true;el.style.display='none';tile.append(el);}
}

async function leaveLive() {
  if(liveRoom){await liveRoom.disconnect();liveRoom=null;}
  const grid=document.querySelector('#video-grid'); if(grid)grid.innerHTML='<div class="empty-video">LIVE otagyndan çykdyňyz.</div>';
  const controls=document.querySelector('#room-controls'); if(controls)controls.hidden=true;
  const status=document.querySelector('#room-status'); if(status)status.textContent='Sapak tamamlandy';
  document.querySelector('#start-live')?.removeAttribute('disabled');
}

async function init() {
  if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
    supabase=createClient(CONFIG.supabaseUrl,CONFIG.supabaseAnonKey);
    const {data:{session}}=await supabase.auth.getSession();
    if(session){await loadProfile(session.user);return;}
  }
  showLogin();
}
init();
