const PROJECT_ID = 'miohfokjzfncyentgcle';
const SUPABASE_URL = 'https://' + PROJECT_ID + '.supabase.co';
const SUPABASE_KEY = 'sb_publishable_DLBgPMxl6uDfpApafeLM5Q_K0GLrgiX';

const enemyTemplates = [
  { name: 'ЧЕРВЬ.EXE', art: '  /\\_/\\  \n ( o.o ) \n  > ^ <  ' },
  { name: 'ТРОЯН_V2', art: ' [x___x] \n /|   |\\ \n  /   \\  ' },
  { name: 'СПАМ-БОТ', art: '  .---.  \n | @ @ | \n  \\___/  ' },
  { name: 'КРИПТО-ЖУК', art: ' \\(o_o)/ \n  (===)  \n  / | \\  ' },
  { name: 'ФАЙРВОЛ', art: ' [#####] \n [# ! #] \n [#####] ' }
];

const bossTemplates = [
  { name: 'МЕГА-ЯДРО', art: ' /=======\\ \n| [X] [X] |\n|  \\===/  |\n \\=======/ ' },
  { name: 'ДЕМОН СЕТИ', art: '  \\     /  \n ( O _ O ) \n /|=====|\\ \n  /     \\  ' }
];

const PERK_POOL = [
  { id: 'sharp_click', rarity: 'common', rarityLabel: 'ОБЫЧНЫЙ ПАТЧ', name: 'Разгон мыши', desc: '+40% к общему урону клика.', apply: (s) => { s.clickMult *= 1.4; } },
  { id: 'bot_overclock', rarity: 'common', rarityLabel: 'ОБЫЧНЫЙ ПАТЧ', name: 'Скрипт-оптимизация', desc: '+45% к авто-урону дронов.', apply: (s) => { s.dpsMult *= 1.45; } },
  { id: 'greed_script', rarity: 'common', rarityLabel: 'ОБЫЧНЫЙ ПАТЧ', name: 'Майнер-кэш', desc: '+50% к награде битами за каждого врага.', apply: (s) => { s.goldMult *= 1.5; } },
  { id: 'crit_module', rarity: 'common', rarityLabel: 'ОБЫЧНЫЙ ПАТЧ', name: 'Уязвимость ядра', desc: '+12% к шансу критического удара (x3 урон).', apply: (s) => { s.critChance = Math.min(95, s.critChance + 12); } },
  { id: 'double_strike', rarity: 'epic', rarityLabel: 'ЭПИЧЕСКИЙ ПАТЧ', name: 'Двойной импульс', desc: 'Удваивает (x2) весь урон от кликов!', apply: (s) => { s.clickMult *= 2.0; } },
  { id: 'swarm_protocol', rarity: 'epic', rarityLabel: 'ЭПИЧЕСКИЙ ПАТЧ', name: 'Рой процессов', desc: 'Удваивает (x2) весь авто-урон в секунду!', apply: (s) => { s.dpsMult *= 2.0; } },
  { id: 'chrono_hack', rarity: 'epic', rarityLabel: 'ЭПИЧЕСКИЙ ПАТЧ', name: 'Заморозка таймера', desc: '+12 секунд к времени на убийство любого босса.', apply: (s) => { s.bossTimeBonus += 12; } },
  { id: 'cursed_berserk', rarity: 'cursed', rarityLabel: 'ПРОКЛЯТЫЙ КОД', name: 'Берсерк-оверклок', desc: 'Урон клика x3.5, НО авто-урон дронов падает на 60%!', apply: (s) => { s.clickMult *= 3.5; s.dpsMult *= 0.4; } },
  { id: 'cursed_greed', rarity: 'cursed', rarityLabel: 'ПРОКЛЯТЫЙ КОД', name: 'Кровавый майнинг', desc: 'Биты с врагов x2.8, НО здоровье всех врагов вырастает на +75%!', apply: (s) => { s.goldMult *= 2.8; s.enemyHpMult *= 1.75; } },
  { id: 'cursed_ai', rarity: 'cursed', rarityLabel: 'ПРОКЛЯТЫЙ КОД', name: 'Автономный ИИ', desc: 'Авто-урон x3.5, НО ручные клики наносят на 80% меньше урона!', apply: (s) => { s.dpsMult *= 3.5; s.clickMult *= 0.2; } },
  { id: 'cursed_glass', rarity: 'cursed', rarityLabel: 'ПРОКЛЯТЫЙ КОД', name: 'Стеклянная пушка', desc: 'Весь урон (клик и авто) x2.2, НО время на боссов сокращается на 10 сек!', apply: (s) => { s.clickMult *= 2.2; s.dpsMult *= 2.2; s.bossTimeBonus = Math.max(-18, s.bossTimeBonus - 10); } }
];

const defaultState = {
  bits: 0, stage: 1, maxStage: 1, kills: 0, baseDpc: 1, baseDps: 0,
  clickMult: 1, dpsMult: 1, goldMult: 1, enemyHpMult: 1, critChance: 5, bossTimeBonus: 0,
  perks: [], playerName: '',
  upgrades: [
    { id: 'blade', name: 'Импульс-клик', desc: '+1 к базовому клику', baseCost: 10, cost: 10, count: 0, type: 'dpc', power: 1 },
    { id: 'bot1', name: 'Мини-дрон', desc: '+2 к базовому авто-урону', baseCost: 35, cost: 35, count: 0, type: 'dps', power: 2 },
    { id: 'laser', name: 'Лазер-патч', desc: '+8 к базовому клику', baseCost: 150, cost: 150, count: 0, type: 'dpc', power: 8 },
    { id: 'turret', name: 'Кибер-турель', desc: '+25 к базовому авто-урону', baseCost: 500, cost: 500, count: 0, type: 'dps', power: 25 },
    { id: 'nuke', name: 'Орбитальный сбой', desc: '+120 к базовому авто-урону', baseCost: 2200, cost: 2200, count: 0, type: 'dps', power: 120 }
  ]
};

let state = JSON.parse(localStorage.getItem('retroSlayerRoguelike')) || JSON.parse(JSON.stringify(defaultState));
let isPaused = false;
let isManualPause = false;
let enemy = { hp: 10, maxHp: 10, reward: 5, isBoss: false, timer: 30 };

const bitsEl = document.getElementById('bits');
const stageEl = document.getElementById('stage');
const maxStageEl = document.getElementById('max-stage');
const totalKillsEl = document.getElementById('total-kills');
const killsToPerkEl = document.getElementById('kills-to-perk');
const dpcEl = document.getElementById('dpc');
const dpsEl = document.getElementById('dps');
const critEl = document.getElementById('crit');
const arenaEl = document.getElementById('arena');
const enemyNameEl = document.getElementById('enemy-name');
const enemyRewardEl = document.getElementById('enemy-reward');
const enemyBtn = document.getElementById('enemy-btn');
const hpFillEl = document.getElementById('hp-fill');
const hpCurrEl = document.getElementById('hp-curr');
const hpMaxEl = document.getElementById('hp-max');
const bossTimerEl = document.getElementById('boss-timer');
const upgradesListEl = document.getElementById('upgrades-list');
const activePerksEl = document.getElementById('active-perks');
const resetBtn = document.getElementById('reset-btn');
const pauseBtn = document.getElementById('pause-btn');
const pauseBanner = document.getElementById('pause-banner');
const perkModal = document.getElementById('perk-modal');
const perkCardsEl = document.getElementById('perk-cards');
const playerNameInput = document.getElementById('player-name');
const submitScoreBtn = document.getElementById('submit-score-btn');
const refreshLbBtn = document.getElementById('refresh-lb-btn');
const lbStatusEl = document.getElementById('lb-status');
const lbListEl = document.getElementById('lb-list');

if (state.playerName) playerNameInput.value = state.playerName;
function getEffectiveDpc() { return Math.max(1, Math.round(state.baseDpc * state.clickMult)); }
function getEffectiveDps() { return Math.round(state.baseDps * state.dpsMult); }

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playBeep(freq = 440, duration = 0.04, type = 'square') {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}
