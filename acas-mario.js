import { Chess } from 'https://cdn.jsdelivr.net/gh/Psyyke/A.C.A.S@33826990003d964dc422ac583d21aca341e834ff/app/assets/engines/libraries/chessjs/chess.js';

const VERSION = 'ACAS-MARIO-POC-20261202-1';
const ACAS_BASE = 'https://cdn.jsdelivr.net/gh/Psyyke/A.C.A.S@33826990003d964dc422ac583d21aca341e834ff/app/assets/engines/Fusion/';
const FIXED_FEN = 'r1bq1rk1/1p1n1ppp/p2ppn2/2p5/4P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 9';
const DEPTH = {800:2,1200:3,1600:5,2000:7};
const $ = id => document.getElementById(id);
const game = new Chess();
let humanColor = 'w', engine = null, board = null, ready = false, thinking = false;
let currentMode = 'start', lastNodes = 0, pendingBestMove = null;

function log(message) {
  const el = $('log'); el.textContent = (el.textContent + message + '\n').slice(-9000); el.scrollTop = el.scrollHeight;
}
function status(message, kind='') { $('status').textContent = message; $('status').className = 'status ' + kind; }
function updateBoard() {
  board.position(game.fen(), true);
  $('moves').innerHTML = '';
  const history = game.history();
  for(let i=0;i<history.length;i+=2) {
    const li=document.createElement('li');
    li.textContent = (Math.floor(i/2)+1)+'. '+history[i]+(history[i+1]?'   '+history[i+1]:'');
    $('moves').appendChild(li);
  }
  $('moves').scrollTop=$('moves').scrollHeight;
}
function depthForLevel() { return DEPTH[Number($('elo').value)] || 3; }
function setEngineOptions() {
  const elo=Number($('elo').value);
  const opts = [
    ['UCI_Elo',elo],['Enemy_Elo',elo],
    ['Personality','Aggressive'],['Personality Strength',160],
    ['Stockfish Weight',65],['Human Plausibility',45],
    ['Tactical Safety',true],['Max Centipawn Loss',80],
    ['Maia Temperature',110],['Candidate Moves',24],
    ['MultiPV',1],['Randomness',0],['Personal Variation',20],
    ['Maia Wait',10000]
  ];
  for(const [name,value] of opts) engine.postMessage('setoption name '+name+' value '+value);
  $('depthState').textContent=depthForLevel();
  $('profileState').textContent='Mario · agressief';
}
function positionCommand() {
  engine.postMessage('position fen '+game.fen());
  engine.postMessage('go depth '+depthForLevel());
  thinking=true; $('thinking')?.remove?.();
  status('Mario denkt na…');
}
function engineTurn() {
  if(!ready || thinking || game.isGameOver() || game.turn()===humanColor) return;
  positionCommand();
}
function startGame(mode='start') {
  if(!ready) return;
  currentMode=mode; humanColor=$('humanColor').value;
  game.load(mode==='fixed'?FIXED_FEN:new Chess().fen());
  board.orientation(humanColor==='w'?'white':'black');
  updateBoard(); thinking=false;
  status('Jij bent aan zet. Mario speelt '+(humanColor==='w'?'zwart':'wit')+'.','good');
  engineTurn();
}
function onDrop(source,target) {
  if(!ready || thinking || game.isGameOver() || game.turn()!==humanColor) return 'snapback';
  const move=game.move({from:source,to:target,promotion:'q'});
  if(!move) return 'snapback';
  updateBoard();
  if(game.isGameOver()) { status('Partij afgelopen: '+gameResult()+'.','good'); return; }
  engineTurn();
}
function gameResult() {
  if(game.isCheckmate()) return 'schaakmat';
  if(game.isDraw()) return 'remise';
  return 'klaar';
}
function handleLine(line) {
  if(typeof line!=='string') return;
  if(line==='uciok') {
    setEngineOptions(); engine.postMessage('isready'); log('UCI-interface gereed; instellingen verzonden.'); return;
  }
  if(line==='readyok') {
    ready=true;
    for(const id of ['newGame','fixedGame','flip']) $(id).disabled=false;
    $('maiaState').textContent='geladen'; $('sfState').textContent='geladen';
    status('Engine geladen. Maia 3 en Stockfish zijn gereed.','good');
    startGame('start'); return;
  }
  if(line.startsWith('info string Fusion:')) {
    const msg=line.replace('info string Fusion:','').trim(); log(msg);
    if(/Maia 3 inference backend/.test(msg)) $('maiaState').textContent=msg.split(':').pop().trim();
    if(/Maia 3 loading/.test(msg)) {
      const n=Number(msg.match(/(\d+)%/)?.[1]||0);
      $('progressBar').style.width=n+'%'; $('progressText').textContent='Maia 3-model laden: '+n+'%';
    }
    if(/Maia 3 initialization|error|unavailable|timed out|recovery exhausted/i.test(msg)) {
      status(msg,'bad'); $('maiaState').textContent='fout';
    }
    return;
  }
  if(line.startsWith('info depth')) {
    const nodes=line.match(/\bnodes (\d+)/); if(nodes) lastNodes=Number(nodes[1]);
    return;
  }
  if(line.startsWith('bestmove ')) {
    thinking=false;
    const move=line.split(/\s+/)[1];
    if(!move || move==='(none)') { status('Mario kon geen zet voorstellen. Bekijk de technische meldingen.','bad'); return; }
    const made=game.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]||'q'});
    if(!made) { status('Engine gaf een ongeldige zet terug: '+move,'bad'); log('ONGELDIGE ZET: '+move); return; }
    updateBoard();
    status('Mario speelde '+made.san+'.','good');
    $('progressText').textContent='Laatste zoekopdracht: '+lastNodes.toLocaleString('nl-NL')+' nodes';
    if(game.isGameOver()) status('Partij afgelopen: '+gameResult()+'.','good');
    return;
  }
}
function init() {
  board=Chessboard('board',{position:'start',draggable:true,onDrop,orientation:'white',
    pieceTheme:'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'});
  $('newGame').addEventListener('click',()=>startGame('start'));
  $('fixedGame').addEventListener('click',()=>startGame('fixed'));
  $('flip').addEventListener('click',()=>board.flip());
  $('humanColor').addEventListener('change',()=>startGame(currentMode));
  $('elo').addEventListener('change',()=>{
    if(!ready) return;
    setEngineOptions();
    log('Maia-profiel gewijzigd. Start een nieuwe partij om dit toe te passen.');
  });
  try {
    engine=new Worker(ACAS_BASE+'fusionWorker.js',{type:'module'});
    engine.onmessage=e=>{
      if(typeof e.data==='string') handleLine(e.data);
      else if(e.data===true) log('Fusion-worker en onderliggende engines gestart.');
    };
    engine.onerror=e=>{status('Workerfout: '+(e.message||'onbekende fout'),'bad');log('WORKER ERROR '+(e.message||''));};
    engine.postMessage('uci');
  } catch(error) { status('Kon ACAS Fusion-worker niet starten: '+error.message,'bad'); }
}
init();
