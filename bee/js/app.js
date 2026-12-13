/* app.js - wires the UI to data, speech and state. */
(function () {
  const { Data, Speech, State } = Bee;
  const $ = id => document.getElementById(id);

  const el = {
    banner: $('banner'),
    levelBtns: document.querySelectorAll('.level-btn'),
    scoreboard: $('scoreboard'),
    game: $('game'),
    complete: $('complete'),
    wordNumber: $('word-number'),
    retryBadge: $('retry-badge'),
    transcript: $('transcript'),
    form: $('answer-form'),
    answer: $('answer'),
    submit: $('submit-btn'),
    giveUp: $('giveup-btn'),
    feedback: $('feedback'),
    reveal: $('reveal'),
    next: $('next-btn'),
    restart: $('restart-btn'),
    cmds: document.querySelectorAll('.cmd'),
    cmdOrigin: $('cmd-origin'),
    rate: $('rate'),
    rateVal: $('rate-val'),
    voice: $('voice'),
    optAuto: $('opt-auto'),
    optOrigin: $('opt-origin'),
    optMw: $('opt-mw'),
    reset: $('reset-btn'),
  };

  let phase = 'idle';   // 'idle' | 'asking' | 'revealed'
  let cmdCount = {};    // how many times each command was used for this word

  /* ---------- helpers ---------- */
  // Compare ignoring case, accents and extra spaces.
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim().replace(/\s+/g, ' ');

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Hide the word (and its other forms) in any text shown on screen.
  function mask(text, rec) {
    const escRe = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const forms = (rec.forms && rec.forms.length) ? rec.forms.slice() : [];
    if (!forms.includes(rec.word)) forms.push(rec.word);
    if (rec.form_of && !forms.includes(rec.form_of)) forms.push(rec.form_of);
    forms.sort((a, b) => b.length - a.length);
    const re = new RegExp('(?<!\\w)(' + forms.map(escRe).join('|') + ')(?!\\w)', 'gi');
    let out = text.replace(re, '_____');
    // Safety net: also hide longer words that start with most of the word.
    const stem = rec.word.length > 4 ? rec.word.slice(0, -2) : rec.word;
    out = out.replace(new RegExp('\\b' + escRe(stem) + '\\w*', 'gi'), '_____');
    return out;
  }

  function spell(word) {
    return word.split('').map(c => (c === '-' ? 'hyphen' : c)).join(', ');
  }

  function speakOpts(extra) {
    return Object.assign({ rate: State.settings.rate, voiceURI: State.settings.voiceURI }, extra);
  }

  function say(text, extra) {
    return Speech.speak(text, speakOpts(extra));
  }

  async function speakWord(rec) {
    const src = rec.audio_file || rec.audio_url;
    if (State.settings.useMwAudio && src) {
      try { await Speech.playUrl(src); return; } catch (e) { /* offline or blocked: fall back to TTS */ }
    }
    await say(rec.word);
  }

  function showBanner(msg) {
    el.banner.textContent = msg;
    el.banner.hidden = !msg;
  }

  /* ---------- rendering ---------- */
  function renderCounts() {
    [1, 2, 3].forEach(l => {
      const n = Data.byLevel(l).length;
      $('count-' + l).textContent = n ? `${n} words` : 'no words yet';
    });
  }

  function renderScore() {
    const lv = State.lv;
    if (!lv) return;
    const { correct, incorrect } = lv.score;
    const total = correct + incorrect;
    $('score-correct').textContent = correct;
    $('score-incorrect').textContent = incorrect;
    $('score-accuracy').textContent = total ? Math.round((correct / total) * 100) + '%' : '–';
    $('score-asked').textContent = lv.done;
    $('score-retry').textContent = lv.retries.length;
  }

  function addLine(label, text) {
    const hint = el.transcript.querySelector('.hint');
    if (hint) hint.remove();
    const p = document.createElement('p');
    p.className = 'line';
    p.innerHTML = `<b>${esc(label)}:</b> ${esc(text)}`;
    el.transcript.appendChild(p);
    el.transcript.scrollTop = el.transcript.scrollHeight;
  }

  function resetTranscript() {
    el.transcript.innerHTML =
      '<p class="hint">Ask the pronouncer questions. The word is hidden in the text, so listen carefully!</p>';
  }

  function setAsking(on) {
    el.answer.disabled = !on;
    el.submit.disabled = !on;
    el.giveUp.disabled = !on;
    el.cmds.forEach(b => { b.disabled = !on; });
    el.cmdOrigin.disabled = !on || !State.settings.allowOrigin;
    el.cmdOrigin.title = State.settings.allowOrigin ? '' : 'Turned off in Settings';
  }

  /* ---------- game flow ---------- */
  function selectLevel(level) {
    if (Data.byLevel(level).length === 0) {
      showBanner(`There are no words in level ${level} yet. Add them to data/words.json.`);
      return;
    }
    showBanner('');
    Speech.cancel();
    State.setLevel(level);
    el.levelBtns.forEach(b => b.classList.toggle('active', Number(b.dataset.level) === level));
    el.scoreboard.hidden = false;
    startWord();
  }

  function startWord() {
    const rec = State.next();
    renderScore();
    if (!rec) {
      phase = 'idle';
      el.game.hidden = true;
      el.complete.hidden = false;
      return;
    }
    el.complete.hidden = true;
    el.game.hidden = false;
    phase = 'asking';
    cmdCount = {};

    el.wordNumber.textContent = State.lv.done + 1;
    el.retryBadge.hidden = !State.isRetry(rec.id);
    resetTranscript();
    el.feedback.textContent = '';
    el.feedback.className = 'feedback';
    el.reveal.hidden = true;
    el.reveal.className = 'reveal';
    el.next.hidden = true;
    el.answer.value = '';
    setAsking(true);
    el.answer.focus();

    if (State.settings.autoSpeak) speakWord(rec);
  }

  function runCommand(cmd) {
    if (phase !== 'asking') return;
    const rec = State.current;
    const n = cmdCount[cmd] = (cmdCount[cmd] || 0);
    cmdCount[cmd] += 1;

    switch (cmd) {
      case 'repeat':
        speakWord(rec);
        break;

      case 'definition': {
        const defs = [];
        (rec.senses || []).forEach(s => (s.definitions || []).forEach(d => defs.push({ pos: s.pos, d })));
        if (!defs.length) { addLine('Definition', 'No definition available.'); break; }
        const item = defs[n % defs.length];
        const rel = rec.form_of
          ? (rec.form_kind === 'derived' ? 'Related to ' : 'Form of ') + rec.form_of + '. ' : '';
        const text = rel + (item.pos ? item.pos + '. ' : '') + item.d;
        addLine('Definition', mask(text, rec));
        say(text);
        break;
      }

      case 'sentence': {
        const ex = rec.examples || [];
        if (!ex.length) { addLine('Sentence', 'No example sentence available for this word.'); break; }
        const text = ex[n % ex.length];
        addLine('Sentence', mask(text, rec));
        say(text);                              // speaks the whole sentence
        break;
      }

      case 'pos': {
        const pos = (rec.parts_of_speech || []).join(' and ');
        if (!pos) { addLine('Part of speech', 'Not available.'); break; }
        addLine('Part of speech', pos);
        say('Part of speech: ' + pos);
        break;
      }

      case 'alt': {
        // 1st press: slow, syllable by syllable. 2nd press: recorded audio (if any).
        if (n % 2 === 1 && (rec.audio_file || rec.audio_url)) {
          addLine('Alternate pronunciation', 'Playing the recorded pronunciation.');
          Speech.playUrl(rec.audio_file || rec.audio_url).catch(() => say(rec.word, { rate: 0.6 }));
        } else {
          const parts = (rec.syllables || rec.word).split(/[\u00b7*]/).filter(Boolean);
          addLine('Alternate pronunciation', 'Spoken slowly, one syllable at a time.');
          say(parts.join(', ') + '. ' + rec.word, { rate: Math.min(State.settings.rate, 0.7) });
        }
        break;
      }

      case 'origin': {
        if (!State.settings.allowOrigin) {
          addLine('Origin', 'Language-of-origin questions are turned off.');
          break;
        }
        if (n === 0 && !rec.origin_guess && rec.origin_note) {
          const t = 'Origin: ' + rec.origin_note + '.';
          addLine('Origin', t);
          say(t);
        } else if (n === 0 && rec.origin_guess) {
          const text = 'Language of origin: ' + rec.origin_guess + '.';
          addLine('Origin', text);
          say(text);
        } else if (rec.etymology) {
          addLine('Etymology', mask(rec.etymology, rec));
          say(rec.etymology);
        } else {
          addLine('Origin', 'Not available for this word.');
        }
        break;
      }
    }
  }

  function finish(correct, typed) {
    const rec = State.current;
    Speech.cancel();
    State.record(correct);
    phase = 'revealed';
    setAsking(false);
    renderScore();

    el.feedback.className = 'feedback ' + (correct ? 'good' : 'bad');
    el.feedback.textContent = correct
      ? '✅ Correct!'
      : `❌ Not quite. The correct spelling is “${rec.word}”.`;

    const firstDef = ((rec.senses || [])[0] || {}).definitions;
    const parts = [];
    parts.push(`<div class="big">${esc(rec.word)}</div>`);
    parts.push(`<div class="meta">${esc(rec.syllables || '')}${
      (rec.pronunciations || []).length ? ' &nbsp;|&nbsp; \\' + esc(rec.pronunciations.join('\\, \\')) + '\\' : ''}${
      (rec.parts_of_speech || []).length ? ' &nbsp;|&nbsp; ' + esc(rec.parts_of_speech.join(', ')) : ''}</div>`);
    if (!correct && typed) parts.push(`<p><b>You typed:</b> ${esc(typed)}</p>`);
    if (firstDef && firstDef[0]) parts.push(`<p><b>Definition:</b> ${esc(firstDef[0])}</p>`);
    if ((rec.examples || [])[0]) parts.push(`<p><b>Example:</b> ${esc(rec.examples[0])}</p>`);
    if (rec.origin_guess) parts.push(`<p><b>Language of origin:</b> ${esc(rec.origin_guess)}</p>`);
    if (rec.etymology) parts.push(`<p class="meta">${esc(rec.etymology)}${rec.first_use ? ' (first use: ' + esc(rec.first_use) + ')' : ''}</p>`);
    if ((rec.alt_spellings || []).length) parts.push(`<p class="meta">Variant spelling: ${esc(rec.alt_spellings.join(', '))}</p>`);
    el.reveal.innerHTML = parts.join('');
    el.reveal.className = 'reveal ' + (correct ? 'good' : 'bad');
    el.reveal.hidden = false;

    el.next.hidden = false;
    el.next.focus();

    if (correct) say('Correct!');
    else say('That is incorrect. The correct spelling is ' + rec.word + ': ' + spell(rec.word));
  }

  function onSubmit(e) {
    e.preventDefault();
    if (phase !== 'asking') return;
    const raw = el.answer.value;
    if (!raw.trim()) return;
    const rec = State.current;
    const guess = norm(raw);

    if (guess === norm(rec.word)) { finish(true, raw); return; }

    const isVariant = (rec.alt_spellings || []).some(a => norm(a) === guess);
    if (isVariant) {
      // Valid variant (e.g. British spelling): not counted either way. Ask for US spelling.
      el.feedback.className = 'feedback info';
      el.feedback.textContent = 'That is an accepted variant spelling, but the US spelling is preferred. Try again!';
      el.answer.select();
      return;
    }
    finish(false, raw.trim());
  }

  /* ---------- settings ---------- */
  function initSettings() {
    const s = State.settings;
    el.rate.value = s.rate;
    el.rateVal.textContent = Number(s.rate).toFixed(2);
    el.optAuto.checked = s.autoSpeak;
    el.optOrigin.checked = s.allowOrigin;
    el.optMw.checked = s.useMwAudio;

    el.rate.addEventListener('input', () => {
      s.rate = Number(el.rate.value);
      el.rateVal.textContent = s.rate.toFixed(2);
      State.save();
    });
    el.voice.addEventListener('change', () => { s.voiceURI = el.voice.value; State.save(); });
    el.optAuto.addEventListener('change', () => { s.autoSpeak = el.optAuto.checked; State.save(); });
    el.optOrigin.addEventListener('change', () => {
      s.allowOrigin = el.optOrigin.checked;
      State.save();
      if (phase === 'asking') setAsking(true);
    });
    el.optMw.addEventListener('change', () => { s.useMwAudio = el.optMw.checked; State.save(); });

    Speech.init(voices => {
      el.voice.innerHTML = '<option value="">Automatic (US English)</option>' +
        voices.map(v => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');
      el.voice.value = s.voiceURI || '';
    });
    if (!Speech.supported) {
      showBanner('Your browser does not support speech synthesis, so words cannot be spoken. Try Chrome, Edge or Safari.');
    }
  }

  /* ---------- boot ---------- */
  async function boot() {
    setAsking(false);
    try {
      await Data.load();
    } catch (err) {
      showBanner(`${err.message} If you opened index.html directly from a folder, run a local server instead ` +
        '(e.g. "python -m http.server") and visit http://localhost:8000.');
      return;
    }
    State.init(Data.words);
    initSettings();
    renderCounts();

    el.levelBtns.forEach(b => b.addEventListener('click', () => selectLevel(Number(b.dataset.level))));
    el.cmds.forEach(b => b.addEventListener('click', () => runCommand(b.dataset.cmd)));
    el.form.addEventListener('submit', onSubmit);
    el.giveUp.addEventListener('click', () => { if (phase === 'asking') finish(false, ''); });
    el.next.addEventListener('click', startWord);
    el.restart.addEventListener('click', () => { State.restartLevel(); startWord(); });
    el.reset.addEventListener('click', () => {
      if (!confirm('Reset all scores and progress for every level?')) return;
      Speech.cancel();
      State.resetAll();
      el.levelBtns.forEach(b => b.classList.remove('active'));
      el.scoreboard.hidden = true;
      el.game.hidden = true;
      el.complete.hidden = true;
      phase = 'idle';
    });

    // Resume the last level if there is saved progress.
    if (State.lastLevel && Data.byLevel(State.lastLevel).length) selectLevel(State.lastLevel);
  }

  boot();
})();
