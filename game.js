function togglePause() {
  if (perkModal.classList.contains('open')) return;
  isManualPause = !isManualPause;
  isPaused = isManualPause;
  pauseBanner.classList.toggle('active', isManualPause);
  pauseBtn.textContent = isManualPause ? '[ ПРОДОЛЖИТЬ ]' : '[ ПАУЗА ]';
  playBeep(isManualPause ? 300 : 500, 0.06);
}

pauseBtn.addEventListener('click', togglePause);

function spawnEnemy() {
  const isBoss = state.stage % 5 === 0;
  const baseHp = Math.floor(10 * Math.pow(1.36, state.stage - 1) * state.enemyHpMult);
  enemy.isBoss = isBoss;
  enemy.maxHp = Math.max(5, isBoss ? baseHp * 4 : baseHp);
  enemy.hp = enemy.maxHp;
  enemy.reward = Math.max(2, Math.floor(enemy.maxHp * 0.45 * state.goldMult));
  enemy.timer = Math.max(8, 30.0 + state.bossTimeBonus);

  arenaEl.classList.toggle('boss-mode', isBoss);
  const pool = isBoss ? bossTemplates : enemyTemplates;
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  enemyNameEl.textContent = tpl.name;
  enemyBtn.textContent = tpl.art;
  enemyRewardEl.textContent = enemy.reward;
  updateEnemyUI();
}

function updateEnemyUI() {
  const pct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
  hpFillEl.style.width = pct + '%';
  hpCurrEl.textContent = Math.ceil(enemy.hp);
  hpMaxEl.textContent = enemy.maxHp;
  if (enemy.isBoss) bossTimerEl.textContent = 'ОСТАЛОСЬ: ' + enemy.timer.toFixed(1) + ' СЕК';
}

function openPerkSelection() {
  isPaused = true;
  perkCardsEl.innerHTML = '';
  const choices = [];
  const available = [...PERK_POOL];

  while (choices.length < 3 && available.length > 0) {
    const roll = Math.random();
    let targetRarity = 'common';
    if (roll > 0.72) targetRarity = 'cursed';
    else if (roll > 0.45) targetRarity = 'epic';

    let poolByRarity = available.filter(p => p.rarity === targetRarity);
    if (poolByRarity.length === 0) poolByRarity = available;

    const picked = poolByRarity[Math.floor(Math.random() * poolByRarity.length)];
    choices.push(picked);
    available.splice(available.indexOf(picked), 1);
  }

  choices.forEach(perk => {
    const card = document.createElement('div');
    card.className = 'perk-card ' + perk.rarity;
    card.innerHTML = '<div><div class="perk-rarity">' + perk.rarityLabel + '</div><div class="perk-card-name">' + perk.name + '</div></div><div class="perk-card-desc">' + perk.desc + '</div>';
    card.onclick = () => selectPerk(perk);
    perkCardsEl.appendChild(card);
  });

  playBeep(520, 0.12, 'triangle');
  perkModal.classList.add('open');
}

function selectPerk(perk) {
  perk.apply(state);
  state.perks.push({ name: perk.name, rarity: perk.rarity });
  perkModal.classList.remove('open');
  isPaused = isManualPause;
  playBeep(880, 0.1, 'square');
  saveGame();
  renderPerks();
  updateUI();
}

function renderPerks() {
  activePerksEl.innerHTML = '';
  state.perks.forEach(p => {
    const badge = document.createElement('span');
    badge.className = 'perk-badge ' + p.rarity;
    badge.textContent = p.name;
    activePerksEl.appendChild(badge);
  });
}

function dealDamage(amount, isClick = false, clickEvent = null) {
  if (isPaused) return;
  let finalDmg = amount;
  let isCrit = false;

  if (isClick) {
    if (Math.random() * 100 < state.critChance) {
      finalDmg *= 3;
      isCrit = true;
    }
    enemyBtn.classList.remove('hit');
    void enemyBtn.offsetWidth;
    enemyBtn.classList.add('hit');
    playBeep(isCrit ? 480 : 260, 0.03, 'sawtooth');

    if (clickEvent) {
      const popup = document.createElement('div');
      popup.className = 'dmg-popup' + (isCrit ? ' crit' : '');
      popup.textContent = (isCrit ? 'CRIT! -' : '-') + finalDmg;
      const rect = arenaEl.getBoundingClientRect();
      popup.style.left = (clickEvent.clientX - rect.left - 15) + 'px';
      popup.style.top = (clickEvent.clientY - rect.top - 15) + 'px';
      arenaEl.appendChild(popup);
      setTimeout(() => popup.remove(), 600);
    }
  }

  enemy.hp -= finalDmg;

  if (enemy.hp <= 0) {
    state.bits += enemy.reward;
    state.stage += 1;
    state.kills += 1;
    if (state.stage > state.maxStage) state.maxStage = state.stage;
    playBeep(620, 0.08, 'square');
    spawnEnemy();
    if (state.kills % 10 === 0) openPerkSelection();
  } else {
    updateEnemyUI();
  }
  updateUI();
}

enemyBtn.addEventListener('click', (e) => dealDamage(getEffectiveDpc(), true, e));

function renderUpgrades() {
  upgradesListEl.innerHTML = '';
  state.upgrades.forEach((upg, index) => {
    const item = document.createElement('div');
    item.className = 'upgrade-item' + (state.bits < upg.cost ? ' disabled' : '');
    item.innerHTML = '<div class="upg-info"><span class="upg-name">' + upg.name + '</span><span class="upg-desc">' + upg.desc + '</span></div><div class="upg-cost">' + upg.cost + ' БИТ<span class="upg-count">УР. ' + upg.count + '</span></div>';
    item.onclick = () => buyUpgrade(index);
    upgradesListEl.appendChild(item);
  });
}

function updateUI() {
  bitsEl.textContent = Math.floor(state.bits);
  stageEl.textContent = state.stage;
  maxStageEl.textContent = state.maxStage;
  totalKillsEl.textContent = state.kills;
  killsToPerkEl.textContent = 10 - (state.kills % 10);
  dpcEl.textContent = getEffectiveDpc();
  dpsEl.textContent = getEffectiveDps();
  critEl.textContent = state.critChance;

  const items = upgradesListEl.children;
  state.upgrades.forEach((upg, i) => {
    if (items[i]) items[i].classList.toggle('disabled', state.bits < upg.cost);
  });
}

function buyUpgrade(index) {
  if (isPaused) return;
  const upg = state.upgrades[index];
  if (state.bits >= upg.cost) {
    state.bits -= upg.cost;
    upg.count += 1;
    upg.cost = Math.ceil(upg.baseCost * Math.pow(1.22, upg.count));
    if (upg.type === 'dpc') state.baseDpc += upg.power;
    if (upg.type === 'dps') state.baseDps += upg.power;
    playBeep(740, 0.05);
    saveGame();
    renderUpgrades();
    updateUI();
  }
}

resetBtn.addEventListener('click', () => {
  if (confirm('Начать новый забег с 1 уровня и сбросить все перки?')) {
    const savedName = playerNameInput.value.trim();
    localStorage.removeItem('retroSlayerRoguelike');
    state = JSON.parse(JSON.stringify(defaultState));
    state.playerName = savedName;
    playerNameInput.value = savedName;
    isManualPause = false;
    isPaused = false;
    pauseBanner.classList.remove('active');
    pauseBtn.textContent = '[ ПАУЗА ]';
    perkModal.classList.remove('open');
    spawnEnemy();
    renderUpgrades();
    renderPerks();
    updateUI();
  }
});

function saveGame() {
  state.playerName = playerNameInput.value.trim();
  localStorage.setItem('retroSlayerRoguelike', JSON.stringify(state));
}

async function loadLeaderboard() {
  lbStatusEl.textContent = 'Загрузка данных...';
  try {
    const res = await fetch(SUPABASE_URL + '/rest/v1/leaderboard?select=name,score&order=score.desc&limit=10', {
      headers: { 'apikey': SUPABASE_KEY }
    });
    if (!res.ok) throw new Error('Код ' + res.status);
    const data = await res.json();
    lbListEl.innerHTML = '';
    if (data.length === 0) {
      lbListEl.innerHTML = '<div class="lb-row"><span>Список пуст. Стань первым!</span></div>';
    } else {
      data.forEach((row, idx) => {
        const div = document.createElement('div');
        div.className = 'lb-row' + (idx === 0 ? ' top-1' : '');
        const safeName = row.name.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        div.innerHTML = '<span><span class="lb-rank">#' + (idx + 1) + '</span>' + safeName + '</span><strong>УР. ' + Number(row.score) + '</strong>';
        lbListEl.appendChild(div);
      });
    }
    lbStatusEl.textContent = 'Синхронизировано.';
  } catch (err) {
    lbStatusEl.textContent = 'Ошибка загрузки: ' + err.message;
  }
}

async function submitScore() {
  const name = playerNameInput.value.trim();
  const recordStage = state.maxStage;
  if (!name) { lbStatusEl.textContent = 'ОШИБКА: Введи свой ник!'; return; }
  saveGame();
  submitScoreBtn.disabled = true;
  lbStatusEl.textContent = 'Отправка рекорда...';
  try {
    const res = await fetch(SUPABASE_URL + '/rest/v1/leaderboard', {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ name: name, score: recordStage })
    });
    if (!res.ok) throw new Error('Код ' + res.status);
    playBeep(880, 0.08);
    lbStatusEl.textContent = 'Уровень ' + recordStage + ' записан в сеть!';
    await loadLeaderboard();
  } catch (err) {
    lbStatusEl.textContent = 'Ошибка отправки: ' + err.message;
  } finally {
    submitScoreBtn.disabled = false;
  }
}

submitScoreBtn.addEventListener('click', submitScore);
refreshLbBtn.addEventListener('click', loadLeaderboard);

setInterval(() => {
  if (isPaused) return;
  const effectiveDps = getEffectiveDps();
  if (effectiveDps > 0) dealDamage(effectiveDps / 10, false);
  if (enemy.isBoss) {
    enemy.timer -= 0.1;
    if (enemy.timer <= 0) {
      state.stage = Math.max(1, state.stage - 1);
      playBeep(150, 0.2, 'sawtooth');
      spawnEnemy();
      updateUI();
    } else {
      updateEnemyUI();
    }
  }
}, 100);

setInterval(saveGame, 5000);
spawnEnemy();
renderUpgrades();
renderPerks();
updateUI();
loadLeaderboard();
