/**
 * Đấu Trường Hán Tự — game engine (demo)
 * Vanilla JavaScript, chạy trực tiếp bằng file://
 */
(function () {
  'use strict';

  const PLAYER_MAX_ENERGY = 4;
  const QUESTION_DELAY = 1100;
  const SKILL_ANIMATION = 750;
  const SOUND_KEY = 'hsk-battle-sound';
  const EMBEDDED = new URLSearchParams(window.location.search).has('embed');

  function postToParent(message) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(message, '*');
    }
  }

  const state = {
    screen: 'home',
    playerCharId: (window.CHARACTERS && window.CHARACTERS[0]) ? window.CHARACTERS[0].id : null,
    difficulty: 'normal',
    maxTime: 6,
    question: null,
    questionNumber: 0,
    deck: [],
    isProcessing: false,
    timerId: null,
    timeLeft: 0,
    nextTimeout: null,
    skillTimeout: null,
    rulesPaused: false,
    audioEnabled: true,
    reviewList: [],
    stats: { correct: 0, wrong: 0, maxCombo: 0, damageDealt: 0 },
    player: { hp: 0, maxHp: 0, energy: 0, combo: 0, shield: false },
    ai: { charId: null, hp: 0, maxHp: 0, energy: 0, maxEnergy: 4, combo: 0, shield: false }
  };

  const $ = (id) => document.getElementById(id);
  const dom = {
    screens: {
      home: $('screen-home'),
      'char-select': $('screen-char-select'),
      battle: $('screen-battle')
    },
    soundIcons: {
      home: $('sound-icon'),
      battle: $('sound-icon-battle')
    },
    btns: {
      toggleSound: $('btn-toggle-sound'),
      toggleSoundBattle: $('btn-toggle-sound-battle'),
      backToHome: $('btn-back-to-home'),
      howToPlay: $('btn-how-to-play'),
      howToPlayChar: $('btn-how-to-play-char'),
      questionHelp: $('btn-question-help'),
      closeHowToPlay: $('btn-close-how-to-play'),
      startBattle: $('btn-start-battle'),
      startBattleCharSelect: $('btn-start-battle-char-select'),
      quitBattle: $('btn-quit-battle'),
      useSkill: $('btn-use-skill'),
      changeChar: $('btn-change-char'),
      restartSame: $('btn-restart-same')
    },
    diffBtns: document.querySelectorAll('.diff-btn'),
    charGrid: $('char-grid'),
    playerGlyph: $('player-glyph'),
    playerName: $('player-name'),
    playerHanzi: $('player-hanzi-text'),
    playerElement: $('player-element-text'),
    playerHpBar: $('player-hp-bar'),
    playerHpText: $('player-hp-text'),
    playerMaxHpText: $('player-max-hp-text'),
    playerEnergyContainer: $('player-energy-container'),
    playerEnergyText: $('player-energy-text'),
    playerEnergyMax: $('player-energy-max'),
    playerComboBadge: $('player-combo-badge'),
    playerComboValue: $('player-combo-value'),
    playerShieldBadge: $('player-shield-badge'),
    aiGlyph: $('ai-glyph'),
    aiName: $('ai-name'),
    aiHanzi: $('ai-hanzi-text'),
    aiElement: $('ai-element-text'),
    aiHpBar: $('ai-hp-bar'),
    aiHpText: $('ai-hp-text'),
    aiMaxHpText: $('ai-max-hp-text'),
    aiEnergyContainer: $('ai-energy-container'),
    aiEnergyText: $('ai-energy-text'),
    aiEnergyMax: $('ai-energy-max'),
    aiComboBadge: $('ai-combo-badge'),
    aiComboValue: $('ai-combo-value'),
    aiShieldBadge: $('ai-shield-badge'),
    battleTurnIndicator: $('battle-turn-indicator'),
    questionTypeLabel: $('question-type-label'),
    learningBadge: $('question-learning-badge'),
    promptHanzi: $('question-prompt-hanzi'),
    promptPinyin: $('question-prompt-pinyin'),
    promptMeaning: $('question-prompt-meaning'),
    timerFill: $('timer-fill'),
    timerText: $('timer-text'),
    answerBtns: document.querySelectorAll('.answer-btn'),
    feedbackText: $('feedback-text'),
    damagePopup: $('damage-popup'),
    damageValue: document.querySelector('.damage-value'),
    skillBanner: $('skill-banner'),
    skillBannerIcon: document.querySelector('.skill-banner-icon'),
    skillBannerText: document.querySelector('.skill-banner-text'),
    modalResult: $('modal-result'),
    resultHeader: document.querySelector('.result-header'),
    resultTitle: document.querySelector('.result-title'),
    resultIcon: document.querySelector('.result-icon'),
    resultCorrect: $('result-correct'),
    resultWrong: $('result-wrong'),
    resultAccuracy: $('result-accuracy'),
    resultMaxCombo: $('result-max-combo'),
    resultDamage: $('result-damage'),
    reviewSection: $('review-section'),
    reviewList: $('review-list'),
    modalHowToPlay: $('modal-how-to-play')
  };

  let audioCtx = null;

  // ===================== Tiện ích =====================
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function shuffle(array) {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function getCharById(id) {
    return (window.CHARACTERS || []).find((c) => c.id === id) || null;
  }

  function getDifficulty(id) {
    return (window.DIFFICULTIES && window.DIFFICULTIES[id]) || window.DIFFICULTIES.normal;
  }

  function safeStorageGet(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }

  function safeStorageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (_) { /* bỏ qua */ }
  }

  // ===================== Âm thanh =====================
  function ensureAudio() {
    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try { audioCtx = new AudioCtor(); } catch (_) { return null; }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playSound(kind) {
    if (!state.audioEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const config = {
      correct: { type: 'sine', f1: 660, f2: 880, dur: 0.18, vol: 0.25 },
      wrong: { type: 'sawtooth', f1: 190, f2: 120, dur: 0.22, vol: 0.18 },
      attack: { type: 'square', f1: 220, f2: 160, dur: 0.10, vol: 0.16 },
      skill: { type: 'triangle', f1: 320, f2: 720, dur: 0.35, vol: 0.3 },
      heal: { type: 'sine', f1: 520, f2: 760, dur: 0.30, vol: 0.22 },
      block: { type: 'sine', f1: 900, f2: 700, dur: 0.12, vol: 0.15 }
    }[kind];

    if (!config) return;

    osc.type = config.type;
    osc.frequency.setValueAtTime(config.f1, now);
    osc.frequency.linearRampToValueAtTime(config.f2, now + config.dur);
    gain.gain.setValueAtTime(config.vol, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + config.dur);
    osc.start(now);
    osc.stop(now + config.dur + 0.02);
  }

  function renderSoundIcons() {
    const icon = state.audioEnabled ? '🔊' : '🔇';
    if (dom.soundIcons.home) dom.soundIcons.home.textContent = icon;
    if (dom.soundIcons.battle) dom.soundIcons.battle.textContent = icon;
  }

  function toggleSound() {
    state.audioEnabled = !state.audioEnabled;
    safeStorageSet(SOUND_KEY, String(state.audioEnabled));
    renderSoundIcons();
  }

  // ===================== Màn hình / chọn nhân vật =====================
  function switchScreen(name) {
    Object.values(dom.screens).forEach((screen) => screen.classList.remove('active'));
    if (dom.screens[name]) dom.screens[name].classList.add('active');
    state.screen = name;
  }

  function renderCharacterGrid() {
    dom.charGrid.innerHTML = '';
    (window.CHARACTERS || []).forEach((char) => {
      const selected = char.id === state.playerCharId;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'select-card' + (selected ? ' active' : '');
      card.dataset.id = char.id;
      card.setAttribute('aria-pressed', selected ? 'true' : 'false');
      card.innerHTML = `
        ${selected ? '<span class="select-card-check" aria-hidden="true"></span>' : ''}
        <span class="select-card-avatar" style="background: linear-gradient(135deg, ${char.palette.from}, ${char.palette.to})">${escapeHtml(char.glyph)}</span>
        <span class="select-card-body">
          <span class="select-card-name">${escapeHtml(char.name)}</span>
          <span class="select-card-hanzi">${escapeHtml(char.hanzi)}</span>
          <span class="select-card-element">${escapeHtml(char.element)}</span>
          <span class="select-card-stats"><b>${char.maxHp}</b> HP <i>·</i> <b>${char.attack}</b> ATK</span>
          <span class="select-card-skill"><b>${escapeHtml(char.skill.name)}</b> — ${escapeHtml(char.skill.description)}</span>
        </span>`;
      dom.charGrid.appendChild(card);
    });
  }

  function renderDifficultyButtons() {
    dom.diffBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === state.difficulty);
    });
  }

  function updateCharSelectButton() {
    dom.btns.startBattleCharSelect.disabled = !state.playerCharId;
  }

  function goToCharSelect() {
    clearBattleTimers();
    closeResultModal();
    hideRules();
    state.isProcessing = false;
    switchScreen('char-select');
    renderCharacterGrid();
    renderDifficultyButtons();
    updateCharSelectButton();
  }

  function goHome() {
    clearBattleTimers();
    closeResultModal();
    hideRules();
    state.isProcessing = false;
    state.question = null;
    switchScreen('home');
  }

  // ===================== Modal =====================
  function openResultModal() {
    dom.modalResult.style.display = 'flex';
  }

  function closeResultModal() {
    dom.modalResult.style.display = 'none';
  }

  function isRulesOpen() {
    return dom.modalHowToPlay.style.display !== 'none';
  }

  function openRules() {
    dom.modalHowToPlay.style.display = 'flex';
    if (state.screen === 'battle' && state.timerId !== null && !state.isProcessing) {
      stopTimer();
      state.rulesPaused = true;
    }
  }

  function closeRules() {
    dom.modalHowToPlay.style.display = 'none';
    if (state.rulesPaused) {
      state.rulesPaused = false;
      if (state.screen === 'battle' && !state.isProcessing) resumeTimer();
    }
  }

  function hideRules() {
    dom.modalHowToPlay.style.display = 'none';
    state.rulesPaused = false;
  }

  // ===================== Bắt đầu trận =====================
  function startBattle() {
    if (!state.playerCharId) return;

    const playerChar = getCharById(state.playerCharId);
    if (!playerChar) return;

    const config = getDifficulty(state.difficulty);
    const candidates = (window.CHARACTERS || []).filter((c) => c.id !== playerChar.id);
    const aiChar = candidates.length
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : playerChar;

    ensureAudio();
    clearBattleTimers();
    closeResultModal();
    hideRules();

    state.maxTime = config.timeLimit;
    state.player = {
      hp: playerChar.maxHp,
      maxHp: playerChar.maxHp,
      energy: 0,
      combo: 0,
      shield: false
    };
    state.ai = {
      charId: aiChar.id,
      hp: aiChar.maxHp,
      maxHp: aiChar.maxHp,
      energy: 0,
      maxEnergy: config.aiEnergyMax,
      combo: 0,
      shield: false
    };
    state.deck = shuffle(window.HSK1_WORDS);
    state.question = null;
    state.questionNumber = 0;
    state.isProcessing = false;
    state.reviewList = [];
    state.stats = { correct: 0, wrong: 0, maxCombo: 0, damageDealt: 0 };
    state.rulesPaused = false;

    switchScreen('battle');
    renderBattleIntro(playerChar, aiChar);
    startNextQuestion();
  }

  function renderBattleIntro(playerChar, aiChar) {
    // Người chơi
    dom.playerGlyph.textContent = playerChar.glyph;
    dom.playerGlyph.style.background = `linear-gradient(135deg, ${playerChar.palette.from}, ${playerChar.palette.to})`;
    dom.playerName.textContent = playerChar.name;
    dom.playerHanzi.textContent = playerChar.hanzi;
    dom.playerElement.textContent = playerChar.element;

    // Đối thủ
    dom.aiGlyph.textContent = aiChar.glyph;
    dom.aiGlyph.style.background = `linear-gradient(135deg, ${aiChar.palette.from}, ${aiChar.palette.to})`;
    dom.aiName.textContent = aiChar.name;
    dom.aiHanzi.textContent = aiChar.hanzi;
    dom.aiElement.textContent = aiChar.element;

    // Nút chiêu
    dom.btns.useSkill.style.display = 'block';
    dom.btns.useSkill.textContent = '🌟 ' + playerChar.skill.name;
    dom.btns.useSkill.disabled = true;
    dom.btns.useSkill.classList.remove('ready');

    // Dọn trạng thái cũ
    dom.feedbackText.textContent = '';
    dom.feedbackText.classList.remove('show');
    dom.feedbackText.removeAttribute('data-type');
    dom.damagePopup.style.display = 'none';
    dom.damagePopup.classList.remove('show');
    dom.skillBanner.style.display = 'none';
    dom.skillBanner.classList.remove('show');
    dom.timerFill.style.width = '100%';
    dom.timerFill.classList.remove('critical');
    dom.timerText.textContent = state.maxTime;

    dom.answerBtns.forEach((btn) => {
      btn.disabled = false;
      btn.classList.remove('correct', 'wrong');
    });

    const playerSide = dom.playerGlyph.closest('.battle-side');
    const aiSide = dom.aiGlyph.closest('.battle-side');
    if (playerSide) playerSide.classList.remove('attacking', 'hit', 'skill-cast');
    if (aiSide) aiSide.classList.remove('attacking', 'hit', 'skill-cast');
    dom.playerGlyph.classList.remove('attacking', 'hit', 'skill-cast');
    dom.aiGlyph.classList.remove('attacking', 'hit', 'skill-cast');

    renderPlayerStats();
    renderAiStats();
  }

  // ===================== Timer =====================
  function renderTimer() {
    const pct = state.maxTime > 0
      ? Math.max(0, Math.min(100, (state.timeLeft / state.maxTime) * 100))
      : 0;
    dom.timerFill.style.width = pct + '%';
    dom.timerText.textContent = Math.ceil(Math.max(0, state.timeLeft));
    dom.timerFill.classList.toggle('critical', pct < 20);
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    if (!state.question || state.isProcessing || state.screen !== 'battle') return;

    renderTimer();
    state.timerId = setInterval(() => {
      if (state.screen !== 'battle' || state.isProcessing) {
        stopTimer();
        return;
      }
      state.timeLeft = Math.max(0, state.timeLeft - 0.1);
      renderTimer();
      if (state.timeLeft <= 0) {
        stopTimer();
        handleTimeout();
      }
    }, 100);
  }

  function resumeTimer() {
    if (state.screen === 'battle' && !state.isProcessing && state.question &&
        state.timeLeft > 0 && state.timerId === null) {
      startTimer();
    }
  }

  function clearBattleTimers() {
    stopTimer();
    if (state.nextTimeout) {
      clearTimeout(state.nextTimeout);
      state.nextTimeout = null;
    }
    if (state.skillTimeout) {
      clearTimeout(state.skillTimeout);
      state.skillTimeout = null;
    }
  }

  // ===================== Câu hỏi =====================
  function startNextQuestion() {
    if (state.screen !== 'battle' || !state.player || !state.ai) return;
    if (state.player.hp <= 0 || state.ai.hp <= 0) return;

    clearBattleTimers();
    state.isProcessing = false;

    dom.answerBtns.forEach((btn) => {
      btn.disabled = false;
      btn.classList.remove('correct', 'wrong');
    });
    dom.feedbackText.textContent = '';
    dom.feedbackText.removeAttribute('data-type');
    dom.feedbackText.classList.remove('show');
    dom.skillBanner.style.display = 'none';
    dom.skillBanner.classList.remove('show');
    dom.damagePopup.style.display = 'none';
    dom.damagePopup.classList.remove('show');

    if (state.deck.length === 0) {
      state.deck = shuffle(window.HSK1_WORDS);
    }
    const word = state.deck.pop();
    const qType = window.QUESTION_TYPES[Math.floor(Math.random() * window.QUESTION_TYPES.length)];
    const correctAnswer = word[qType.answerField];

    const usedValues = new Set([correctAnswer]);
    const distractorPool = [];
    window.HSK1_WORDS.forEach((item) => {
      if (item.id === word.id) return;
      const val = item[qType.answerField];
      if (!usedValues.has(val)) {
        usedValues.add(val);
        distractorPool.push(val);
      }
    });
    const options = shuffle([correctAnswer, ...shuffle(distractorPool).slice(0, 3)]);
    state.question = { word, type: qType, correctAnswer, options };

    state.questionNumber += 1;
    dom.battleTurnIndicator.textContent = 'Câu ' + state.questionNumber;
    dom.questionTypeLabel.textContent = qType.label;

    if (dom.learningBadge) {
      const isNew = word.sessionStatus === 'new';
      dom.learningBadge.textContent = isNew ? 'Từ mới' : 'Ôn lại';
      dom.learningBadge.dataset.kind = isNew ? 'new' : 'review';
    }

    [dom.promptHanzi, dom.promptPinyin, dom.promptMeaning].forEach((el) => {
      el.style.display = 'none';
    });
    const promptEl = qType.promptField === 'hanzi'
      ? dom.promptHanzi
      : qType.promptField === 'pinyin'
        ? dom.promptPinyin
        : dom.promptMeaning;
    promptEl.textContent = word[qType.promptField];
    promptEl.style.display = 'block';

    dom.answerBtns.forEach((btn, idx) => {
      btn.querySelector('.answer-content').textContent = options[idx];
      btn.dataset.correct = String(options[idx] === correctAnswer);
      btn.dataset.kind = qType.answerField;
      btn.disabled = false;
      btn.classList.remove('correct', 'wrong');
    });

    state.timeLeft = state.maxTime;
    renderTimer();
    updateSkillButton();

    if (isRulesOpen()) {
      state.rulesPaused = true;
      stopTimer();
    } else {
      state.rulesPaused = false;
      startTimer();
    }
  }

  function scheduleNextQuestion() {
    if (state.nextTimeout) clearTimeout(state.nextTimeout);
    state.nextTimeout = setTimeout(() => {
      state.nextTimeout = null;
      if (state.screen === 'battle' && state.player.hp > 0 && state.ai.hp > 0) {
        startNextQuestion();
      }
    }, QUESTION_DELAY);
  }

  // ===================== Trả lời =====================
  function handleAnswer(btn) {
    if (state.screen !== 'battle' || state.isProcessing || !state.question) return;

    state.isProcessing = true;
    stopTimer();
    dom.answerBtns.forEach((item) => { item.disabled = true; });
    updateSkillButton();

    if (btn.dataset.correct === 'true') {
      btn.classList.add('correct');
      handleCorrect();
    } else {
      btn.classList.add('wrong');
      dom.answerBtns.forEach((item) => {
        if (item.dataset.correct === 'true') item.classList.add('correct');
      });
      handleWrong();
    }
  }

  function handleCorrect() {
    const playerChar = getCharById(state.playerCharId);
    if (!playerChar) return;

    postToParent({ type: 'battle-answer', wordId: state.question.word.id, correct: true });
    playSound('correct');
    state.stats.correct += 1;
    state.player.energy = Math.min(PLAYER_MAX_ENERGY, state.player.energy + 1);
    state.player.combo += 1;
    state.stats.maxCombo = Math.max(state.stats.maxCombo, state.player.combo);
    state.ai.combo = 0;

    let damage = playerChar.attack;
    let blocked = false;

    if (state.ai.shield) {
      state.ai.shield = false;
      blocked = true;
      playSound('block');
      showFeedback('AI đã chặn đòn!', 'block');
    } else {
      state.ai.hp = Math.max(0, state.ai.hp - damage);
      state.stats.damageDealt += damage;
      playSound('attack');
      showDamage(damage, 'ai');
      showFeedback(`Chính xác! ${damage} sát thương`, 'correct');
      playAttackAnimation(dom.playerGlyph, dom.aiGlyph);
    }

    renderPlayerStats();
    renderAiStats();
    updateSkillButton();

    if (state.ai.hp <= 0) {
      endGame(true);
    } else {
      scheduleNextQuestion();
    }
  }

  function handleWrong() {
    const word = state.question.word;
    postToParent({ type: 'battle-answer', wordId: word.id, correct: false });
    state.stats.wrong += 1;
    state.player.combo = 0;
    addReviewWord(word);
    showFeedback('Sai rồi! Đáp án đúng: ' + state.question.correctAnswer, 'wrong');
    playSound('wrong');
    renderPlayerStats();
    renderAiStats();
    aiAttack();
  }

  function handleTimeout() {
    if (state.screen !== 'battle' || state.isProcessing || !state.question) return;
    state.isProcessing = true;
    stopTimer();
    dom.answerBtns.forEach((item) => { item.disabled = true; });
    dom.answerBtns.forEach((item) => {
      if (item.dataset.correct === 'true') item.classList.add('correct');
    });

    const word = state.question.word;
    postToParent({ type: 'battle-answer', wordId: word.id, correct: false });
    state.stats.wrong += 1;
    state.player.combo = 0;
    addReviewWord(word);
    showFeedback('Hết giờ! Đáp án đúng: ' + state.question.correctAnswer, 'wrong');
    playSound('wrong');
    renderPlayerStats();
    renderAiStats();
    aiAttack();
  }

  function addReviewWord(word) {
    if (!word) return;
    if (!state.reviewList.some((item) => item.id === word.id)) {
      state.reviewList.push(word);
    }
  }

  // ===================== AI tấn công =====================
  function scaleAiDamage(amount, config) {
    return Math.max(1, Math.round(amount * config.aiDamageMul));
  }

  function computeSkillEffect(char, isAi) {
    const skill = char.skill;
    const config = getDifficulty(state.difficulty);
    const actor = isAi ? state.ai : state.player;
    const target = isAi ? state.player : state.ai;
    let damage = 0;
    let heal = 0;
    let shield = false;

    switch (skill.type) {
      case 'burst':
        damage = skill.damage;
        if (target.maxHp > 0 && target.hp / target.maxHp < skill.executeThreshold) {
          damage += skill.executeBonus;
        }
        break;
      case 'heal':
        damage = skill.damage;
        heal = skill.heal;
        break;
      case 'combo':
        damage = Math.min(skill.maxDamage, skill.baseDamage + skill.perCombo * actor.combo);
        break;
      case 'shield':
        damage = skill.damage;
        shield = true;
        break;
      default:
        damage = 0;
    }

    if (isAi) damage = scaleAiDamage(damage, config);
    return { damage, heal, shield, name: skill.name, glyph: skill.hanzi || char.glyph };
  }

  function aiAttack() {
    const aiChar = getCharById(state.ai.charId);
    const playerChar = getCharById(state.playerCharId);
    if (!aiChar || !playerChar) return;

    const config = getDifficulty(state.difficulty);
    const usesSkill = state.ai.energy >= state.ai.maxEnergy;
    let damage;
    let heal = 0;
    let shieldSelf = false;

    if (usesSkill) {
      state.ai.energy = 0;
      const effect = computeSkillEffect(aiChar, true);
      damage = effect.damage;
      heal = effect.heal;
      shieldSelf = effect.shield;
      showSkillBanner(aiChar, effect.name, false);
      playSound('skill');
    } else {
      damage = scaleAiDamage(aiChar.attack, config);
    }

    // Hiệu ứng tự thân của chiêu AI vẫn áp dụng kể cả khi đòn bị chặn.
    if (heal > 0) {
      state.ai.hp = Math.min(state.ai.maxHp, state.ai.hp + heal);
      playSound('heal');
      showDamage('+' + heal, 'heal');
    }
    if (shieldSelf) {
      state.ai.shield = true;
    }

    let blocked = false;
    if (state.player.shield) {
      state.player.shield = false;
      blocked = true;
      playSound('block');
      showFeedback('Khiên đã chặn đòn!', 'block');
    }

    if (!blocked) {
      state.player.hp = Math.max(0, state.player.hp - damage);
      state.ai.combo += 1;
      if (!usesSkill) {
        state.ai.energy = Math.min(state.ai.maxEnergy, state.ai.energy + 1);
      }
      playSound('attack');
      showDamage(damage, 'player');
      playAttackAnimation(dom.aiGlyph, dom.playerGlyph);
    }

    renderPlayerStats();
    renderAiStats();

    if (state.player.hp <= 0) {
      endGame(false);
    } else {
      scheduleNextQuestion();
    }
  }

  // ===================== Chiêu người chơi =====================
  function usePlayerSkill() {
    if (state.screen !== 'battle' || state.isProcessing || !state.question) return;
    if (state.player.energy < PLAYER_MAX_ENERGY) return;

    const playerChar = getCharById(state.playerCharId);
    if (!playerChar) return;

    ensureAudio();
    state.isProcessing = true;
    stopTimer();
    dom.answerBtns.forEach((btn) => { btn.disabled = true; });

    const effect = computeSkillEffect(playerChar, false);
    state.player.energy = 0;

    showSkillBanner(playerChar, effect.name, true);
    playSound('skill');
    const playerSide = dom.playerGlyph.closest('.battle-side');
    if (playerSide) playerSide.classList.add('skill-cast');

    let blocked = false;
    if (effect.damage > 0 && state.ai.shield) {
      state.ai.shield = false;
      blocked = true;
      playSound('block');
      showFeedback('AI đã chặn chiêu!', 'block');
    } else if (effect.damage > 0) {
      state.ai.hp = Math.max(0, state.ai.hp - effect.damage);
      state.stats.damageDealt += effect.damage;
      showDamage(effect.damage, 'ai');
      playSound('attack');
    }

    // Hồi máu / tạo khiên của người chơi vẫn có tác dụng kể cả khi AI chặn.
    if (effect.heal > 0) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + effect.heal);
      playSound('heal');
      showDamage('+' + effect.heal, 'heal');
    }
    if (effect.shield) {
      state.player.shield = true;
    }

    renderPlayerStats();
    renderAiStats();
    updateSkillButton();

    state.skillTimeout = setTimeout(() => {
      state.skillTimeout = null;
      const side = dom.playerGlyph.closest('.battle-side');
      if (side) side.classList.remove('skill-cast');
      dom.skillBanner.style.display = 'none';
      dom.skillBanner.classList.remove('show');

      if (state.ai.hp <= 0) {
        endGame(true);
        return;
      }

      state.isProcessing = false;
      dom.answerBtns.forEach((btn) => { btn.disabled = false; });
      updateSkillButton();

      if (isRulesOpen()) {
        state.rulesPaused = true;
        stopTimer();
      } else {
        resumeTimer();
      }
    }, SKILL_ANIMATION);
  }

  // ===================== Hiệu ứng =====================
  function playAttackAnimation(attacker, target) {
    const attackerSide = attacker.closest('.battle-side') || attacker;
    const targetSide = target.closest('.battle-side') || target;
    attackerSide.classList.add('attacking');
    targetSide.classList.add('hit');
    setTimeout(() => {
      attackerSide.classList.remove('attacking');
      targetSide.classList.remove('hit');
    }, 550);
  }

  function showDamage(value, kind) {
    if (!dom.damagePopup || !dom.damageValue) return;
    dom.damageValue.textContent = value;
    dom.damagePopup.dataset.kind = kind;
    dom.damagePopup.style.display = 'flex';
    dom.damagePopup.classList.add('show');
    dom.damagePopup.style.animation = 'none';
    // Đảm bảo chạy lại animation.
    void dom.damagePopup.offsetWidth;
    dom.damagePopup.style.animation = '';
    setTimeout(() => {
      dom.damagePopup.classList.remove('show');
      dom.damagePopup.style.display = 'none';
    }, 850);
  }

  function showFeedback(text, type) {
    dom.feedbackText.textContent = text;
    dom.feedbackText.dataset.type = type;
    dom.feedbackText.classList.add('show');
  }

  function showSkillBanner(char, skillName, isPlayer) {
    if (!dom.skillBanner) return;
    dom.skillBannerIcon.textContent = char.glyph;
    dom.skillBannerText.textContent = `${char.name} tung ${skillName}!`;
    dom.skillBanner.classList.toggle('ai', !isPlayer);
    dom.skillBanner.style.display = 'flex';
    dom.skillBanner.classList.add('show');
  }

  // ===================== Render battle =====================
  function renderEnergyPips(container, energy, max) {
    if (!container) return;
    container.innerHTML = '';
    const total = Math.max(0, max);
    for (let i = 0; i < total; i++) {
      const pip = document.createElement('span');
      pip.className = 'energy-pip' + (i < energy ? ' active' : '');
      container.appendChild(pip);
    }
  }

  function renderPlayerStats() {
    const p = state.player;
    const pct = p.maxHp > 0 ? Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100)) : 0;
    dom.playerHpBar.style.width = pct + '%';
    dom.playerHpBar.classList.toggle('low', pct <= 25);
    dom.playerHpText.textContent = Math.max(0, Math.ceil(p.hp));
    dom.playerMaxHpText.textContent = p.maxHp;

    dom.playerEnergyText.textContent = p.energy;
    if (dom.playerEnergyMax) dom.playerEnergyMax.textContent = PLAYER_MAX_ENERGY;
    renderEnergyPips(dom.playerEnergyContainer, p.energy, PLAYER_MAX_ENERGY);

    dom.playerComboBadge.style.display = p.combo > 1 ? 'inline-flex' : 'none';
    dom.playerComboValue.textContent = p.combo;
    dom.playerShieldBadge.style.display = p.shield ? 'inline-flex' : 'none';
  }

  function renderAiStats() {
    const a = state.ai;
    const pct = a.maxHp > 0 ? Math.max(0, Math.min(100, (a.hp / a.maxHp) * 100)) : 0;
    dom.aiHpBar.style.width = pct + '%';
    dom.aiHpBar.classList.toggle('low', pct <= 25);
    dom.aiHpText.textContent = Math.max(0, Math.ceil(a.hp));
    dom.aiMaxHpText.textContent = a.maxHp;

    dom.aiEnergyText.textContent = a.energy;
    if (dom.aiEnergyMax) dom.aiEnergyMax.textContent = a.maxEnergy;
    renderEnergyPips(dom.aiEnergyContainer, a.energy, a.maxEnergy);

    dom.aiComboBadge.style.display = a.combo > 1 ? 'inline-flex' : 'none';
    dom.aiComboValue.textContent = a.combo;
    dom.aiShieldBadge.style.display = a.shield ? 'inline-flex' : 'none';
  }

  function updateSkillButton() {
    const ready = state.screen === 'battle' && !state.isProcessing &&
      state.player.energy >= PLAYER_MAX_ENERGY;
    dom.btns.useSkill.disabled = !ready;
    dom.btns.useSkill.classList.toggle('ready', ready);
  }

  // ===================== End game =====================
  function endGame(win) {
    clearBattleTimers();
    state.isProcessing = true;
    state.screen = 'result';
    postToParent({ type: 'battle-result', victory: win, stats: { ...state.stats } });

    dom.skillBanner.style.display = 'none';
    dom.skillBanner.classList.remove('show');
    dom.feedbackText.textContent = '';
    dom.feedbackText.classList.remove('show');
    dom.resultHeader.classList.toggle('win', win);
    dom.resultHeader.classList.toggle('lose', !win);
    dom.resultTitle.textContent = win ? 'Chiến thắng!' : 'Thất bại!';
    dom.resultIcon.textContent = win ? '🏆' : '💀';

    dom.resultCorrect.textContent = state.stats.correct;
    dom.resultWrong.textContent = state.stats.wrong;
    const total = state.stats.correct + state.stats.wrong;
    const accuracy = total > 0 ? Math.round((state.stats.correct / total) * 100) : 0;
    dom.resultAccuracy.textContent = accuracy + '%';
    dom.resultMaxCombo.textContent = state.stats.maxCombo;
    dom.resultDamage.textContent = state.stats.damageDealt;

    dom.reviewList.innerHTML = '';
    if (state.reviewList.length > 0) {
      dom.reviewSection.style.display = 'block';
      state.reviewList.forEach((word) => {
        const li = document.createElement('li');
        li.className = 'review-item';
        const hanzi = document.createElement('span');
        hanzi.className = 'review-hanzi';
        hanzi.textContent = word.hanzi;
        const pinyin = document.createElement('span');
        pinyin.className = 'review-pinyin';
        pinyin.textContent = word.pinyin;
        const meaning = document.createElement('span');
        meaning.className = 'review-meaning';
        meaning.textContent = word.meaning;
        li.append(hanzi, pinyin, meaning);
        dom.reviewList.appendChild(li);
      });
    } else {
      dom.reviewSection.style.display = 'none';
    }

    openResultModal();
  }

  function quitBattle() {
    clearBattleTimers();
    closeResultModal();
    hideRules();
    state.isProcessing = false;
    state.question = null;
    switchScreen('home');
  }

  // ===================== Khởi tạo =====================
  function bindEvents() {
    dom.btns.toggleSound.addEventListener('click', () => {
      ensureAudio();
      toggleSound();
    });
    dom.btns.toggleSoundBattle.addEventListener('click', () => {
      ensureAudio();
      toggleSound();
    });

    dom.btns.startBattle.addEventListener('click', () => {
      ensureAudio();
      goToCharSelect();
    });
    dom.btns.backToHome.addEventListener('click', goHome);
    dom.btns.howToPlay.addEventListener('click', openRules);
    dom.btns.howToPlayChar.addEventListener('click', openRules);
    dom.btns.questionHelp.addEventListener('click', openRules);
    dom.btns.closeHowToPlay.addEventListener('click', closeRules);

    dom.btns.startBattleCharSelect.addEventListener('click', () => {
      ensureAudio();
      startBattle();
    });
    dom.btns.quitBattle.addEventListener('click', quitBattle);
    dom.btns.changeChar.addEventListener('click', goToCharSelect);
    dom.btns.restartSame.addEventListener('click', startBattle);
    dom.btns.useSkill.addEventListener('click', usePlayerSkill);

    dom.diffBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        state.difficulty = e.currentTarget.dataset.diff;
        renderDifficultyButtons();
      });
    });

    dom.charGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.select-card');
      if (!card) return;
      state.playerCharId = card.dataset.id;
      renderCharacterGrid();
      updateCharSelectButton();
    });

    dom.answerBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => handleAnswer(e.currentTarget));
    });
  }

  function initBridge() {
    if (!EMBEDDED) return;
    window.addEventListener('message', (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object' || data.type !== 'battle-init') return;

      const incoming = Array.isArray(data.words) ? data.words : [];
      window.HSK1_WORDS = incoming.map((word) => ({
        ...word,
        meaning: word.meaning ?? word.vietnamese ?? ''
      }));

      clearBattleTimers();
      closeResultModal();
      hideRules();
      state.isProcessing = false;
      state.question = null;
      state.deck = [];
      state.questionNumber = 0;
      state.reviewList = [];
      state.stats = { correct: 0, wrong: 0, maxCombo: 0, damageDealt: 0 };
      state.screen = 'home';

      if (data.autoStart) {
        goToCharSelect();
      } else {
        goHome();
      }
      postToParent({ type: 'battle-initialized' });
    });
  }

  function init() {
    const saved = safeStorageGet(SOUND_KEY);
    if (saved !== null) state.audioEnabled = saved === 'true';
    renderSoundIcons();

    if (!state.playerCharId && window.CHARACTERS && window.CHARACTERS[0]) {
      state.playerCharId = window.CHARACTERS[0].id;
    }

    bindEvents();
    initBridge();
    renderCharacterGrid();
    renderDifficultyButtons();
    updateCharSelectButton();
    if (EMBEDDED) postToParent({ type: 'battle-ready' });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
