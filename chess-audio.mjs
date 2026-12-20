import {createMinimalSounds,soundEventForMove} from "/studiecentrum/woodpecker/minimal-sounds.mjs?v=2";

// One preference across every chessboard, independent of muting and volume.
export const AUDIO_SET_KEY = "schaakkanaal-board-audio-set";
export function mountChessAudio({settings, fallback="standard", enabled=()=>true, volume=()=>100, signal, wrap=false, study=false}={}) {
  const life = new AbortController();
  const opts = {signal:life.signal};
  let context, sounds, standard = new Map(), selected = fallback;
  const read = () => {try {const v=localStorage.getItem(AUDIO_SET_KEY);return v==="minimal"||v==="standard"?v:fallback;}catch{return selected;}};
  selected=read();
  const label=document.createElement("label"), caption=document.createElement("span"), select=document.createElement("select");
  select.id="boardAudioSet";label.htmlFor=select.id;
  for(const set of ["standard","minimal"]){const option=document.createElement("option");option.value=set;select.append(option);}
  label.append(caption);
  const anchor=settings.querySelector('label[for="coordinateMode"], .volume-setting, #styleStatus');
  if(wrap){label.append(select);settings.insertBefore(label,anchor||null);}
  else {settings.insertBefore(label,anchor||null);settings.insertBefore(select,anchor||null);}
  let studyToggle, studyLabel;
  if(study){
    const row=document.createElement("label");row.style.cssText="display:flex;align-items:center;gap:8px;cursor:pointer;";
    studyToggle=document.createElement("input");studyToggle.type="checkbox";studyToggle.id="studySoundToggle";studyLabel=document.createElement("span");
    try{studyToggle.checked=localStorage.getItem("schaakkanaal-study-sound-enabled")==="true";}catch{}
    row.append(studyToggle,studyLabel);settings.insertBefore(row,label);
    studyToggle.addEventListener("change",()=>{try{localStorage.setItem("schaakkanaal-study-sound-enabled",String(studyToggle.checked));}catch{}},opts);
  }
  function allowed(){return !life.signal.aborted&&!document.hidden&&enabled()&&(!studyToggle||studyToggle.checked)&&volume()>0;}
  function translate(){
    const en=document.documentElement.lang==="en";
    caption.textContent=en?"Sound set":"Geluidsset";
    select.options[0].textContent=en?"Standard":"Standaard";select.options[1].textContent="Minimal";
    if(studyLabel)studyLabel.textContent=en?"Sound":"Geluid";
  }
  translate();select.value=selected;
  window.addEventListener("schaak:languagechange",translate,opts);
  const observer=new MutationObserver(translate);observer.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  select.addEventListener("change",()=>{selected=select.value;try{localStorage.setItem(AUDIO_SET_KEY,selected);}catch{}unlock();},opts);
  window.addEventListener("storage",e=>{if(e.key===AUDIO_SET_KEY){selected=read();select.value=selected;}},opts);
  function unlock(){
    if(selected!=="minimal"||!allowed())return;
    try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;context??=new AC();if(context.state==="suspended")context.resume().catch(()=>{});}catch{}
  }
  document.addEventListener("pointerdown",unlock,{...opts,capture:true});
  document.addEventListener("keydown",unlock,{...opts,capture:true});
  function playMinimal(move,position){
    if(selected!=="minimal")return false;
    if(!allowed())return true;
    unlock();if(!context)return true;
    const event=position?.isCheck?.()?"move":soundEventForMove(move||{});
    const play=()=>{if(allowed()&&selected==="minimal"&&context.state==="running"){sounds??=createMinimalSounds(context);sounds.play(event,volume());}};
    try{if(context.state==="running")play();else context.resume().then(play).catch(()=>{});}catch{}
    return true;
  }
  function play(move,position){
    if(!allowed()||playMinimal(move,position))return;
    const event=position?.isCheck?.()?"check":move?.flags?.includes("k")||move?.flags?.includes("q")?"castle":move?.captured?"capture":"move";
    try{if(!standard.has(event))standard.set(event,new Audio("/"+event+".mp3"));const audio=standard.get(event);audio.volume=Math.max(0,Math.min(1,volume()/100));audio.currentTime=0;audio.play()?.catch(()=>{});}catch{}
  }
  function cleanup(){if(life.signal.aborted)return;life.abort();observer.disconnect();context?.close().catch(()=>{});for(const audio of standard.values())audio.pause();}
  window.addEventListener("schaak:beforepagechange",cleanup,{...opts,once:true});
  window.addEventListener("pagehide",e=>{if(!e.persisted)cleanup();},opts);
  signal?.addEventListener("abort",cleanup,{once:true});
  return {play,playMinimal,allowed,setVolume(v){sounds?.setVolume(v);for(const audio of standard.values())audio.volume=Math.max(0,Math.min(1,v/100));}};
}
