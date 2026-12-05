/* ============================================================================
   VERONIKA'S ESPAÑA — "The Letter That Writes Itself" + "Open-When Capsule"
   NOW WITH A FRONT DOOR: a petal-falling crossroads menu for Veru.
     ✿ door 01  "Flower Field for my Veru"  → opens your Garden.html
     ✈ door 02  "spain trip"                → enters the site below, unchanged
   ----------------------------------------------------------------------------
   QUICK START
     npm create vite@latest veronika-espana -- --template react
     cd veronika-espana
     npm install
     npm install three @react-three/fiber framer-motion
     (React 18 project? use: npm install three @react-three/fiber@8 framer-motion)

   FOLDER STRUCTURE
     veronika-espana/
     ├─ public/
     │  ├─ Garden.html      <-- PUT YOUR FLOWER-FIELD PAGE HERE (door 01 opens it)
     │  └─ images/          <-- THE 96 PHOTOS: img1.jpeg ... img96.jpeg
     ├─ src/App.jsx         <-- THIS FILE (replace the template one)
     ├─ src/main.jsx        <-- keep Vite default
     └─ src/index.css       <-- EMPTY THIS FILE (all styles live here)
   RUN:  npm run dev  ·  npm run build  ·  npm run preview

   ★ HOW HER REPLY ACTUALLY REACHES YOU  (the "Napiš mi zpátky" section)
     FORMSUBMIT is preconfigured below:
       - The postcard uses a named message field and a FormSubmit action URL.
       - The site submits with FormSubmit's AJAX endpoint so the postcard stays
         on the page. The normal action remains as a no-JavaScript fallback.
       - The first submission triggers a one-time activation email. Confirm it
         from your inbox before expecting later messages to arrive.
     WhatsApp and email-app fallbacks are also preconfigured below.
     Every message is also kept in the capsule on her device.

   EDIT EVERYTHING CZECH in MESSAGES + OPEN_WHEN. Sender name: SITE.senderName.
   Garden door URL: GARDEN.url. Missing photos → hand-drawn placeholders.
   Sound OFF by default. prefers-reduced-motion respected everywhere.
   ========================================================================== */

import React, {
  Component, useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import {
  AnimatePresence, MotionConfig, motion, useMotionValue,
  useReducedMotion, useScroll, useSpring, useTransform,
} from 'framer-motion';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/* ============================================================================
   1 · CONFIG — the only blocks you need to touch
   ========================================================================== */
const SITE = {
  senderName: '', // <-- SEM NAPIŠ SVÉ JMÉNO (např. 'Honza'). Prázdné = beze jména.
  imageDir: '/images',
  imageName: (i) => `img${i}.jpeg`,
  photoCount: 96,
};
const imageUrl = (i) => `${SITE.imageDir}/${SITE.imageName(i)}`;

const GARDEN = {
  url: '/Garden.html', // <-- tvoje zahrada pro Veru: hoď Garden.html do public/
};

const REPLY = {
  web3formsKey: '', // Not used; FormSubmit is configured below.
  email: 'sarthak20490@gmail.com', // FormSubmit AJAX endpoint + email-app fallback
  formSubmitToken: '58e7ff0769ade027b04e84550fecd60b', // Invisible FormSubmit action token
  whatsapp: '919646972354', // India country code + number, digits only
  subject: 'A letter from Veronika ♡',
};
const replyChannel = () => (REPLY.web3formsKey ? 'web3forms' : REPLY.email ? 'formsubmit' : 'manual');

/* Optional per-photo metadata. Nothing is invented — fill in later if you want.
   7: { title: 'Zlatá hodina', location: '', tags: ['slunce'], caption: '…' }, */
const PHOTO_OVERRIDES = {};

const PRESS_SETS = [
  { ids: [2, 9], notes: ['sem jsem ti vlepil kousek toho světla', 'a tenhle úsměv znám nazpaměť'] },
  { ids: [27, 41, 56], notes: ['tři chvíle, které bych si dal do rámečku', 'přesně takhle voní léto', 'a tady jsi zářila nejvíc'] },
  { ids: [73, 88], notes: ['tohle si schovám pro šedé dny', 'a přesně takhle vypadá štěstí'] },
];

const OPEN_WHEN = [
  {
    id: 'slunce', icon: '☀', label: '…ti bude chybět španělské slunce', photoIds: [7, 19, 31],
    message: 'Tak se na chvíli zastav a zavři oči. Pamatuješ, jak hřálo? Přesně takové teplo v sobě nosíš pořád — jen ho někdy zapomeneš cítit. Tohle léto ti nikdo nevezme. A já ti ho budu připomínat, dokud ho zase neuvidíš sama.',
  },
  {
    id: 'den', icon: '☾', label: '…budeš mít za sebou špatný den', photoIds: [12, 44, 68],
    message: 'Ahoj. Jestli tohle čteš, ten den přišel. Nemusíš mi vyprávět, jak byl těžký — věřím ti. Zvládneš to, i když tomu teď nevěříš. A nemusíš to zvládat sama: jsem s tebou. Vždycky.',
  },
  {
    id: 'spanek', icon: '✶', label: '…nebudeš moct usnout', photoIds: [5, 52, 90],
    message: 'Nech ty myšlenky chvíli plavat, nemusíš je dnes všechny vyřešit. Představ si místo z jedné z těch fotek — tu vůni, to světlo. Dýchej pomalu. Já držím stráž. Dobrou noc, moje milovaná.',
  },
  {
    id: 'stysk', icon: '♡', label: '…se ti bude stýskat po mně', photoIds: [23, 58, 81],
    message: 'Tak tohle je náš malý trik: stýskání je jen láska, která neví, kam se dát. Schovej si ji sem. Až se uvidíme, proměníme ji zpátky. Do té doby — podívej se na ty fotky a věz, že já se dívám na tebe. Pořád.',
  },
  {
    id: 'pysny', icon: '✿', label: '…budeš potřebovat slyšet, že jsem na tebe pyšný', photoIds: [1, 36, 96],
    message: 'Jsem. Úplně normálně, potichu, každý den. Ne jen když se něco povede — i když máš strach a jdeš do toho stejně. Tohle je dopis, který ti to připomene, když to zrovna nebudeš schopná slyšet nahlas.',
  },
];

/* ============================================================================
   2 · MESSAGES — every Czech word of the gift lives here
   ========================================================================== */
const MESSAGES = {
  brand: "VERONIKA'S ESPAÑA",
  gate: {
    brand: '✿ pro Veru',
    kicker: '· rozcestí ·',
    title: 'ahoj Veru ♡',
    sub: 'Mám pro tebe dva malé světy. Vyber si, kam dneska půjdeš.',
    gardenTitleA: 'Flower Field',
    gardenTitleB: 'for my Veru',
    gardenNote: 'kvítí, které ti nikdy neuvadne ♡',
    spainTitle: 'spain trip',
    spainNote: '96 vzpomínek, dopis a naše kapsle',
    key1: 'klávesa 1',
    key2: 'klávesa 2',
    hint: 'psst — jde to i klávesami 1 a 2 ✿',
    bubble: 'mňau ♡',
    backLabel: 'Zpět na rozcestí',
  },
  hero: {
    overline: 'Osobní dopis · Španělsko · 96 vzpomínek uvnitř',
    subtitle: 'Un verano, mil vzpomínek.',
    intro: 'Malý kousek Španělska. Velká sbírka vzpomínek. A jedno místo, které patří jen tobě.',
    sealHint: 'uvnitř je všechno. rozlom pečeť ♡',
    sealLabel: 'Rozlomit pečeť a otevřít dopis',
    openedNote: 'pečeť je zlomená — dopis je tvůj ♡',
    readCue: 'číst dopis ↓',
    address: 'pro Veroniku ♡',
    stamp: 'POŠTA LÁSKY',
    ps: 'P. S. uvnitř je i místo, kde mi můžeš odepsat.',
  },
  letter: {
    overline: '01 — Dopis',
    titleA: 'Dopis, který se ',
    titleB: 'píše sám',
    sub: 'čti pomalu. inkoust ti ho dopisuje přímo před očima ♡',
    pages: ['list první · pro tebe', 'list druhý · to nejdůležitější', 'list třetí · slib'],
    salute: 'Moje milovaná Veroniko,',
    p1: 'Tenhle malý svět je jen pro tebe. Každá fotografie v sobě ukrývá kousek slunce, smíchu a okamžiků, které sis odvezla ze Španělska. Chtěl jsem vytvořit něco, díky čemu se k nim budeš moct kdykoliv vrátit. Protože tvoje vzpomínky jsou krásné, ale ty jsi pro mě ještě mnohem krásnější.',
    hand2: 'A teď to, co jsem ti chtěl říct…',
    p2: 'Kdybych mohl, schoval bych ti trochu toho španělského slunce do kapsy, abys ho měla vždycky po ruce ve dnech, kdy bude všechno trochu šedivé. Ale protože to neumím, vytvořil jsem ti alespoň tohle malé místo plné krásných vzpomínek.',
    p3: 'Nemusíš mít vždycky všechno rozmyšlené. Nemusíš být pořád ta, která všechno zvládá. Mně stačí, že jsi to ty — se vším, co k tomu patří. S tvým smíchem, s tvými nápady, i s tím, jak se tváříš, když se ti něco nepovede. I tohle všechno mám rád.',
    p4: 'Až spolu pojedeme na naši první společnou cestu, slibuju, že ponesu těžký batoh, že se neztratím (tedy… pokusím se), a že tě nechám vybrat všechny zmrzliny světa. Protože sledovat, jak si vybíráš příchuť, je prý lepší než jakákoli památka.',
    p5: 'Do té doby si prosím pamatuj: ať jsi kdekoliv, jsem s tebou. Každá tvoje cesta má doma někoho, komu na tobě záleží víc, než umí vyjádřit slovy. A když slova nestačí, postavím ti třeba celý web.',
    ps: 'P. S. Dole na stránce je místo, kde mi můžeš odepsat. A kapsle s dopisy pro dny, kdy budeš potřebovat slyšet můj hlas. ♡',
    sign: 'S veškerou láskou,',
    signFallback: 'vždycky tvůj ♡',
  },
  gallery: {
    overline: '02 — Vložené vzpomínky',
    titleA: 'Devadesát šestkrát ',
    titleB: 'ty',
    sub: 'Všechny fotky, které jsem ti vlepil do alba. Klikni na kteroukoliv a ponoř se dovnitř.',
    searchLabel: 'Hledat místo nebo vzpomínku...',
    reset: 'Zobrazit všechny fotografie',
    emptyTitle: 'Hmm, tahle vzpomínka se tu zatím neschovává.',
    emptySub: 'Zkus jiné slovo — nebo se vrať ke všem fotkám.',
    shown: 'Zobrazeno',
    found: 'Nalezeno',
    hint: 'pssst — otevřenou fotku můžeš listovat šipkami na klávesnici ♡',
    defaultCaption: 'Vzpomínka ze Španělska',
    fallback: 'Tenhle obrázek se ztratil po cestě… ale vzpomínka zůstává ♡',
  },
  interlude1: {
    text: 'Možná sis ze Španělska přivezla spoustu fotografii, ale já bych si z každého takového místa nejraději odnesl jen jednu věc — okamžik, ve kterém se usmíváš.',
    kicker: 'poznámka mezi řádky',
  },
  interlude2: {
    text: 'Fotky jsou zvláštní kouzlo. Zmáčkneš spoušť na setinu sekundy — a kousek toho dne ti zůstane napořád. Přesně takhle si chci pamatovat všechno, co prožijeme spolu.',
    kicker: 'malá úvaha',
  },
  capsule: {
    overline: '04 — Kapsle na horší dny',
    titleA: 'Otevři, ',
    titleB: 'až…',
    sub: 'pět dopisů pro pět různých dnů. každý se otevře pomalu — jako doopravdy ♡',
    shelfNote: 'zapečetěno s láskou',
    openedChip: 'otevřeno ♡',
    sealedChip: 'zapečetěno',
    reopen: 'Přečíst znovu',
    notesTitle: 'Vzkazy zabalené v kapsli',
    notesSub: 'všechno, co mi napíšeš, zůstává i tady — jako naše malá sbírka ♡',
    quickPlaceholder: 'Nech tu vzkaz pro budoucí nás…',
    quickBtn: 'Zabalit ♡',
    notesEmpty: 'Kapsle je zatím prázdná — nech tu první vzkaz ♡',
    kindReply: '💌 odpověď',
    kindNote: '✶ vzkaz',
    localOnly: 'zůstává jen tady v kapsli',
  },
  finale: {
    overline: '05 — Závěr',
    hand: 'a to je celé. teda — kromě toho, že tě miluju ♡',
    quote: 'Ať tě život zavede kamkoliv, doufám, že si vždycky najdeš důvod se usmívat. A já doufám, že budu mít to štěstí být u toho.',
    sign: 'S veškerou láskou, vždycky tvůj. ❤️',
    btn: 'Poslat pohlazení ♥',
    words: ['pro tebe', 'jen tak', 'protože ty', 'sluníčko', '♡'],
    secretKicker: 'tajná zpráva ♡',
    secret: 'A ještě jedna věc, kterou ti neříkám dost často: jsem na tebe pyšný. Úplně normálně, potichu, každý den.',
  },
  footer: {
    made: 'Vyrobeno s láskou, inkoustem a trochou kódu.',
    meta: '96 fotografií · jedno léto · jedna ty',
    rights: 'Žádná práva vyhrazena. Jen láska. ♡',
    top: 'Zpátky na začátek ↑',
  },
  ui: {
    skip: 'Přeskočit na vzpomínky',
    navLabel: 'Navigace stránkou',
    menuOpen: 'Otevřít menu',
    menuClose: 'Zavřít menu',
    menuHand: 'kam chceš jít?',
    soundOn: 'Vypnout zvuk',
    soundOff: 'Zapnout zvuk',
    sound: 'Zvuk',
    close: 'Zavřít',
    prev: 'Předchozí fotografie',
    next: 'Další fotografie',
    lbHint: '← → listovat · Esc zavřít',
    lbLabel: 'Prohlížení fotografie',
    open: 'otevřít',
    photoFallbackTitle: 'Vzpomínka čeká na svůj obrázek',
    undo: 'Vrátit',
    noteDeleted: 'Vzkaz vyndán z kapsle.',
    notePacked: 'Zabaleno v kapsli ♡',
    copied: 'Zkopírováno ♡',
    copyFail: 'Kopírování se nepovedlo — označ text ručně.',
    expand: 'Rozbalit vzkaz',
    collapse: 'Sbalit vzkaz',
    del: 'Vyndat z kapsle',
    retry: 'Zkusit znovu odeslat',
    copyNote: 'Zkopírovat vzkaz',
  },
};
const STATUS_META = {
  sending: { label: 'letí…', tone: 'warn' },
  delivered: { label: 'doručeno do schránky ✓', tone: 'ok' },
  saved: { label: 'uloženo v kapsli', tone: 'info' },
  queued: { label: 'čeká na signál', tone: 'warn' },
  error: { label: 'nepodařilo se odeslat', tone: 'err' },
  wa: { label: 'předáno WhatsAppu ✓', tone: 'ok' },
  mail: { label: 'otevřen e-mail ✓', tone: 'info' },
};

const NAV_LINKS = [
  { id: 'dopis', label: 'Dopis' },
  { id: 'vzpominky', label: 'Vzpomínky' },
  { id: 'napsat', label: 'Napiš mi' },
  { id: 'kapsle', label: 'Kapsle' },
];
const SECTION_IDS = ['obalka', ...NAV_LINKS.map((l) => l.id)];

/* ============================================================================
   3 · DATA + HELPERS
   ========================================================================== */
const PHOTOS = Array.from({ length: SITE.photoCount }, (_, idx) => {
  const n = idx + 1;
  const o = PHOTO_OVERRIDES[n] || {};
  return {
    id: n, number: n, src: imageUrl(n),
    title: o.title || '', location: o.location || '', tags: o.tags || [], caption: o.caption || '',
  };
});
const pad2 = (n) => String(n).padStart(2, '0');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const photoMatches = (p, q) =>
  [p.title, p.location, p.caption, (p.tags || []).join(' '), String(p.number), pad2(p.number)]
    .some((f) => norm(f).includes(q));
const vzpominkyWord = (n) => (n === 1 ? 'vzpomínka' : n >= 2 && n <= 4 ? 'vzpomínky' : 'vzpomínek');
const usmevyWord = (n) => (n === 1 ? 'úsměv' : n >= 2 && n <= 4 ? 'úsměvy' : 'úsměvů');
const altFor = (p) =>
  `Vzpomínka ze Španělska — fotografie ${p.number} z ${SITE.photoCount}` +
  (p.title ? ` — ${p.title}` : '') + (p.location ? `, ${p.location}` : '');
const EASE = [0.22, 1, 0.36, 1];
const uid = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const csDate = (ts) => {
  try { return new Date(ts).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long' }); }
  catch (e) { return ''; }
};
const loadLS = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
  catch (e) { return fallback; }
};
const saveLS = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };

/* ============================================================================
   4 · DELIVERY — how her words reach you (see header comment)
   ========================================================================== */
async function deliverMessage(text) {
  const ch = replyChannel();
  if (ch === 'web3forms') {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: REPLY.web3formsKey, subject: REPLY.subject,
        from_name: 'Veronika ♡', message: text, botcheck: '',
      }),
    });
    const j = await r.json();
    if (!j.success) throw new Error(j.message || 'send failed');
    return 'delivered';
  }
  if (ch === 'formsubmit') {
    // Used for background/offline retries only. The main postcard submit uses
    // the native POST form and the private token in its action attribute.
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(REPLY.email)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: 'Veronika ♡',
        message: text,
        _subject: REPLY.subject,
        _template: 'table',
        _captcha: 'false',
      }),
    });
    const j = await r.json();
    // FormSubmit may return success as either boolean true or string "true".
    if (String(j.success).toLowerCase() !== 'true') {
      throw new Error(j.message || 'FormSubmit could not send this message');
    }
    return 'delivered';
  }
  throw new Error('manual');
}

/* ============================================================================
   5 · HOOKS
   ========================================================================== */
function useMedia(query) {
  const [match, setMatch] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const fn = (e) => setMatch(e.matches);
    fn(mq);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [query]);
  return match;
}
const useIsMobile = () => useMedia('(max-width: 860px)');
const usePointerFine = () => useMedia('(pointer: fine)');

let bodyLocks = 0;
function useBodyLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    bodyLocks += 1;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      bodyLocks = Math.max(0, bodyLocks - 1);
      if (bodyLocks === 0) document.documentElement.style.overflow = '';
    };
  }, [active]);
}
function useSectionSpy(setActive, world) {
  useEffect(() => {
    if (world !== 'spain') return undefined;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); }),
      { rootMargin: '-38% 0px -55% 0px', threshold: 0 },
    );
    SECTION_IDS.forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [setActive, world]);
}

/* ============================================================================
   6 · SOUND — synthesized warmth. OFF by default; starts only on user toggle.
   ========================================================================== */
function createSoundEngine() {
  let ctx = null; let master = null; let timer = null; let started = false; let startToken = 0;
  const padNodes = [];
  const SCALE = [220, 277.18, 329.63, 369.99, 440, 554.37];
  const ensure = () => {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    return true;
  };
  const buildPad = () => {
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 520; filt.Q.value = 0.5;
    const padGain = ctx.createGain(); padGain.gain.value = 0.16;
    filt.connect(padGain); padGain.connect(master);
    [110, 164.81, 220, 277.18].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? 'sine' : 'triangle';
      o.frequency.value = f; o.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain(); g.gain.value = i < 2 ? 0.5 : 0.2;
      o.connect(g); g.connect(filt); o.start(); padNodes.push(o);
    });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ctx.createGain(); lg.gain.value = 150;
    lfo.connect(lg); lg.connect(filt.frequency); lfo.start(); padNodes.push(lfo);
  };
  const chime = (freq, vol = 0.05, dur = 1.8) => {
    if (!ctx || !started) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const h = ctx.createOscillator(); h.type = 'sine'; h.frequency.value = freq * 2.01;
    const g = ctx.createGain(); const hg = ctx.createGain(); hg.gain.value = 0.3;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); h.connect(hg); hg.connect(g); g.connect(master);
    o.start(t); h.start(t); o.stop(t + dur + 0.1); h.stop(t + dur + 0.1);
  };
  const armTimer = () => {
    if (timer) return;
    timer = setInterval(() => {
      if (started) chime(SCALE[Math.floor(Math.random() * SCALE.length)], 0.024, 3.4);
    }, 7000);
  };
  return {
    async start() {
      if (!ensure()) return;
      const token = ++startToken;
      try { await ctx.resume(); } catch (e) { return; }
      if (token !== startToken) return;
      started = true;
      if (!padNodes.length) buildPad();
      armTimer();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.9);
    },
    stop() {
      if (!ctx) return;
      startToken += 1;
      started = false;
      if (timer) { clearInterval(timer); timer = null; }
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      setTimeout(() => { if (!started && ctx && ctx.state === 'running') ctx.suspend(); }, 800);
    },
    pop() {
      if (!ctx || !started) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(430, t);
      o.frequency.exponentialRampToValueAtTime(920, t + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.26);
    },
    open() { chime(329.63, 0.055, 2.2); chime(440, 0.045, 2.6); chime(554.37, 0.04, 3); },
    dispose() {
      startToken += 1;
      if (timer) clearInterval(timer);
      started = false;
      if (ctx && ctx.state !== 'closed') ctx.close();
      ctx = null;
    },
  };
}

/* ============================================================================
   7 · THREE.JS BACKGROUND — sun, dust, floating pressed memories
   ========================================================================== */
function makeRadialTexture(hex, inner = 0.55) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const r = parseInt(hex.slice(1, 3), 16);
  const gg = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, `rgba(${r},${gg},${b},${inner})`);
  grad.addColorStop(0.45, `rgba(${r},${gg},${b},${inner * 0.35})`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function makePlaceholderTexture(id) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 640;
  const g = c.getContext('2d');
  g.fillStyle = '#161616'; g.fillRect(0, 0, 512, 640);
  const grad = g.createLinearGradient(0, 640, 0, 260);
  grad.addColorStop(0, 'rgba(255,216,77,0.16)');
  grad.addColorStop(1, 'rgba(255,216,77,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = 'rgba(255,244,214,0.28)'; g.lineWidth = 3;
  g.setLineDash([10, 8]); g.strokeRect(22, 22, 468, 596); g.setLineDash([]);
  g.strokeStyle = '#FFD84D'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.arc(256, 232, 82, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(256 + Math.cos(a) * 106, 232 + Math.sin(a) * 106);
    g.lineTo(256 + Math.cos(a) * (i % 2 ? 126 : 140), 232 + Math.sin(a) * (i % 2 ? 126 : 140));
    g.stroke();
  }
  g.strokeStyle = 'rgba(255,216,77,0.9)'; g.lineWidth = 6;
  g.beginPath(); g.arc(228, 222, 12, Math.PI, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(284, 222, 12, Math.PI, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(256, 244, 26, 0.25, Math.PI - 0.25); g.stroke();
  g.fillStyle = '#FF4FA3'; g.font = '44px Georgia, serif'; g.textAlign = 'center';
  g.fillText('♡', 256, 392);
  g.fillStyle = '#FFD84D'; g.font = '600 58px Georgia, serif';
  g.fillText(`№ ${pad2(id)}`, 256, 462);
  g.fillStyle = 'rgba(255,244,214,0.75)'; g.font = '26px Georgia, serif';
  g.fillText('vzpomínka čeká', 256, 508);
  g.fillStyle = 'rgba(255,244,214,0.35)'; g.font = '19px monospace';
  g.fillText(SITE.imageName(id), 256, 584);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function usePhotoTexture(src, id) {
  const invalidate = useThree((s) => s.invalidate);
  const [tex, setTex] = useState(() => makePlaceholderTexture(id));
  const texRef = useRef(tex);
  useEffect(() => {
    let live = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      src,
      (t) => {
        if (!live) { t.dispose(); return; }
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        const old = texRef.current;
        texRef.current = t;
        setTex(t);
        if (old) old.dispose();
      },
      undefined,
      () => {},
    );
    return () => { live = false; if (texRef.current) texRef.current.dispose(); };
  }, [src, id]);
  useEffect(() => { invalidate(); }, [tex, invalidate]);
  return tex;
}
const SUN_VERT = `
uniform float uTime;
varying vec3 vN;
varying vec3 vP;
void main() {
  vN = normalize(normalMatrix * normal);
  float wob = sin(position.x * 3.1 + uTime * 0.6)
            * sin(position.y * 4.3 - uTime * 0.4)
            * sin(position.z * 3.7 + uTime * 0.5);
  vec3 p = position + normal * wob * 0.045;
  vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const SUN_FRAG = `
uniform float uTime;
varying vec3 vN;
varying vec3 vP;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec3(1.0, 0.0, 0.0));
  float c = hash(i + vec3(0.0, 1.0, 0.0));
  float d = hash(i + vec3(1.0, 1.0, 0.0));
  float e = hash(i + vec3(0.0, 0.0, 1.0));
  float g = hash(i + vec3(1.0, 0.0, 1.0));
  float h = hash(i + vec3(0.0, 1.0, 1.0));
  float k = hash(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
             mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
}
void main() {
  float fres = pow(1.0 - abs(vN.z), 2.0);
  float gran = noise(vP * 2.6 + vec3(0.0, uTime * 0.12, uTime * 0.07));
  float gran2 = noise(vP * 6.5 - vec3(uTime * 0.1));
  vec3 core = vec3(1.0, 0.847, 0.302);
  vec3 deep = vec3(1.0, 0.62, 0.18);
  vec3 hot = vec3(1.0, 0.957, 0.839);
  vec3 col = mix(deep, core, 0.45 + 0.55 * gran);
  col = mix(col, hot, pow(gran2, 3.0) * 0.55);
  col += vec3(1.0, 0.84, 0.3) * fres * 0.9;
  col += vec3(1.0, 0.31, 0.64) * pow(fres, 3.0) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}`;
const GLOW_VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const GLOW_FRAG = `
uniform float uTime;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float pulse = 0.9 + 0.1 * sin(uTime * 0.8);
  float a = pow(max(0.0, 1.0 - d), 2.6) * 0.6 * pulse;
  vec3 col = mix(vec3(1.0, 0.84, 0.3), vec3(1.0, 0.45, 0.55), d * 0.35);
  gl_FragColor = vec4(col, a);
}`;
const DUST_VERT = `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
varying vec3 vC;
varying float vTw;
void main() {
  vC = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aPhase * 0.8) + aPhase * 6.2831);
  vTw = tw;
  gl_PointSize = aSize * tw * (160.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const DUST_FRAG = `
varying vec3 vC;
varying float vTw;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vC, a * 0.85 * vTw);
}`;
function Corona({ reduced }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame(({ clock }) => { if (!reduced) uniforms.uTime.value = clock.elapsedTime; });
  return (
    <mesh position={[0, 0, -0.4]} raycast={() => null}>
      <planeGeometry args={[11, 11]} />
      <shaderMaterial uniforms={uniforms} vertexShader={GLOW_VERT} fragmentShader={GLOW_FRAG} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}
function OrbitRings({ reduced }) {
  const ringA = useRef();
  const ringB = useRef();
  const heart = useRef();
  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(25, 25);
    s.bezierCurveTo(25, 25, 20, 0, 0, 0);
    s.bezierCurveTo(-30, 0, -30, 35, -30, 35);
    s.bezierCurveTo(-30, 55, -10, 77, 25, 95);
    s.bezierCurveTo(60, 77, 80, 55, 80, 35);
    s.bezierCurveTo(80, 35, 80, 0, 50, 0);
    s.bezierCurveTo(35, 0, 25, 25, 25, 25);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: true, bevelSize: 3, bevelThickness: 3, bevelSegments: 2, steps: 1 });
    geo.center();
    return geo;
  }, []);
  useEffect(() => () => heartGeo.dispose(), [heartGeo]);
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    if (ringA.current) ringA.current.rotation.z = -0.35 + t * 0.02;
    if (ringB.current) ringB.current.rotation.z = 0.5 - t * 0.014;
    if (heart.current) {
      const a = t * 0.32;
      heart.current.position.set(Math.cos(a) * 3.05, Math.sin(a) * 3.05, 0);
      heart.current.rotation.set(0, t * 0.9, Math.PI);
    }
  });
  return (
    <group>
      <group ref={ringA} rotation={[1.12, 0, -0.35]}>
        <mesh raycast={() => null}>
          <torusGeometry args={[3.05, 0.012, 8, 160]} />
          <meshBasicMaterial color="#FFF4D6" transparent opacity={0.32} />
        </mesh>
        <mesh ref={heart} geometry={heartGeo} scale={0.0042} position={[3.05, 0, 0]} rotation={[0, 0, Math.PI]} raycast={() => null}>
          <meshStandardMaterial color="#FF4FA3" emissive="#FF4FA3" emissiveIntensity={0.55} roughness={0.35} />
        </mesh>
      </group>
      <group ref={ringB} rotation={[1.35, 0.25, 0.5]}>
        <mesh raycast={() => null}>
          <torusGeometry args={[3.95, 0.009, 8, 160]} />
          <meshBasicMaterial color="#FF4FA3" transparent opacity={0.2} />
        </mesh>
      </group>
    </group>
  );
}
function Sun({ position, radius, reduced }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const core = useRef();
  useFrame(({ clock }) => {
    if (reduced) return;
    uniforms.uTime.value = clock.elapsedTime;
    if (core.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 0.7) * 0.012;
      core.current.scale.setScalar(s);
    }
  });
  return (
    <group position={position}>
      <Corona reduced={reduced} />
      <mesh ref={core} raycast={() => null}>
        <sphereGeometry args={[radius, 96, 96]} />
        <shaderMaterial uniforms={uniforms} vertexShader={SUN_VERT} fragmentShader={SUN_FRAG} />
      </mesh>
      <OrbitRings reduced={reduced} />
      <pointLight color="#FFD84D" intensity={40} distance={26} decay={1.6} />
    </group>
  );
}
function Dust({ count, reduced }) {
  const pts = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const data = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const col = new Float32Array(count * 3);
    const palette = [[1, 0.847, 0.302], [1, 0.957, 0.839], [1, 0.957, 0.839], [1, 0.847, 0.302], [1, 0.31, 0.639]];
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 15;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 0.5;
      size[i] = 0.35 + Math.random() * 0.85;
      phase[i] = Math.random();
      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }
    return { pos, size, phase, col };
  }, [count]);
  useFrame(({ clock }) => {
    if (reduced) return;
    uniforms.uTime.value = clock.elapsedTime;
    if (pts.current) {
      pts.current.rotation.y = clock.elapsedTime * 0.016;
      pts.current.position.y = Math.sin(clock.elapsedTime * 0.11) * 0.2;
    }
  });
  return (
    <points ref={pts} raycast={() => null} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[data.size, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[data.phase, 1]} />
        <bufferAttribute attach="attributes-aColor" args={[data.col, 3]} />
      </bufferGeometry>
      <shaderMaterial uniforms={uniforms} vertexShader={DUST_VERT} fragmentShader={DUST_FRAG} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
const shadowTexSingleton = { tex: null };
const glowTexSingleton = { tex: null };
function getShadowTex() {
  if (!shadowTexSingleton.tex) shadowTexSingleton.tex = makeRadialTexture('#000000', 0.5);
  return shadowTexSingleton.tex;
}
function getGlowTex() {
  if (!glowTexSingleton.tex) glowTexSingleton.tex = makeRadialTexture('#FFD84D', 0.5);
  return glowTexSingleton.tex;
}
function PhotoFrame3D({ cfg, reduced, onOpen }) {
  const group = useRef();
  const glowMat = useRef();
  const [hover, setHover] = useState(false);
  const tex = usePhotoTexture(imageUrl(cfg.id), cfg.id);
  const w = cfg.w;
  const h = cfg.w / cfg.r;
  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    if (!reduced) {
      g.position.y = cfg.pos[1] + Math.sin(t * cfg.speed + cfg.phase) * 0.13;
      g.rotation.z = cfg.rz + Math.sin(t * 0.45 + cfg.phase) * 0.02;
      g.rotation.y = cfg.ry + Math.sin(t * 0.3 + cfg.phase) * 0.03;
    }
    const target = hover ? 1.07 : 1;
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, target, 0.12));
    if (glowMat.current) {
      glowMat.current.opacity = THREE.MathUtils.lerp(glowMat.current.opacity, hover ? 0.55 : 0, 0.12);
    }
  });
  return (
    <group
      ref={group}
      position={cfg.pos}
      rotation={[cfg.rx || 0, cfg.ry, cfg.rz]}
      onClick={(e) => { e.stopPropagation(); onOpen(cfg.id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
    >
      <mesh position={[0, -0.04, -0.09]} raycast={() => null}>
        <planeGeometry args={[w * 1.7, h * 1.6]} />
        <meshBasicMaterial ref={glowMat} map={getGlowTex()} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0.06, -0.1, -0.05]} raycast={() => null}>
        <planeGeometry args={[w * 1.35, h * 1.32]} />
        <meshBasicMaterial map={getShadowTex()} transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh>
        <planeGeometry args={[w + 0.14, h + 0.24]} />
        <meshStandardMaterial color="#FFF4D6" roughness={0.85} metalness={0} />
      </mesh>
      <mesh position={[0, 0.05, 0.012]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}
const DESKTOP_FRAMES = [
  { id: 4, pos: [-4.4, 1.6, 0.3], ry: 0.3, rz: -0.08, w: 1.35, r: 0.8, speed: 0.55, phase: 0.4 },
  { id: 29, pos: [-3.0, -1.75, 0.8], ry: 0.18, rz: 0.07, w: 1.15, r: 1, speed: 0.7, phase: 2.1 },
  { id: 63, pos: [-5.7, -0.3, -0.6], ry: 0.45, rz: -0.12, w: 1.0, r: 0.8, speed: 0.5, phase: 4.2 },
];
const MOBILE_FRAMES = [
  { id: 4, pos: [-1.45, 2.6, 0.1], ry: 0.2, rz: -0.08, w: 0.82, r: 0.8, speed: 0.55, phase: 0.4 },
  { id: 63, pos: [1.5, 2.2, 0.3], ry: -0.2, rz: 0.09, w: 0.88, r: 1, speed: 0.65, phase: 2.4 },
];
function Rig({ pointerRef, reduced }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { invalidate(); }, [invalidate]);
  useFrame(({ camera, clock }) => {
    if (reduced) return;
    const p = pointerRef.current;
    const t = clock.elapsedTime;
    const tx = p.x * 0.55 + Math.sin(t * 0.1) * 0.1;
    const ty = -p.y * 0.35 + Math.cos(t * 0.13) * 0.07;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, tx, 0.035);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, ty, 0.035);
    camera.lookAt(0, 0.1, 0);
  });
  return null;
}
function SceneContent({ isMobile, reduced, pointerRef, onOpenById }) {
  const frames = isMobile ? MOBILE_FRAMES : DESKTOP_FRAMES;
  const sunPos = isMobile ? [0, 1.7, -1.8] : [3.1, -0.1, -1.6];
  const sunR = isMobile ? 1.15 : 1.6;
  return (
    <>
      <ambientLight intensity={0.55} color="#FFF4D6" />
      <directionalLight position={[4, 6, 8]} intensity={0.7} color="#FFF4D6" />
      <pointLight position={[-6, -3, 4]} intensity={12} distance={22} decay={1.8} color="#FF4FA3" />
      <fog attach="fog" args={['#090909', 12, 26]} />
      <Sun position={sunPos} radius={sunR} reduced={reduced} />
      <Dust count={isMobile ? 120 : 300} reduced={reduced} />
      {frames.map((cfg) => (
        <PhotoFrame3D key={cfg.id} cfg={cfg} reduced={reduced} onOpen={onOpenById} />
      ))}
      <Rig pointerRef={pointerRef} reduced={reduced} />
    </>
  );
}
class SceneBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
function HeroCanvas({ active, reduced, isMobile, pointerRef, onOpenById, fallback }) {
  const canWebGL = useMemo(() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) { return false; }
  }, []);
  if (!canWebGL) return fallback;
  return (
    <SceneBoundary fallback={fallback}>
      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 0, 11], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        frameloop={reduced ? 'demand' : active ? 'always' : 'demand'}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <SceneContent isMobile={isMobile} reduced={reduced} pointerRef={pointerRef} onOpenById={onOpenById} />
      </Canvas>
    </SceneBoundary>
  );
}

/* ============================================================================
   8 · UI ATOMS
   ========================================================================== */
function Overline({ children }) {
  return <p className="overline">{children}</p>;
}
function Reveal({ children, delay = 0, y = 30, className = '', once = true }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.25 }} transition={{ duration: 0.85, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}
function Magnetic({ children, strength = 0.28, className = '' }) {
  const fine = usePointerFine();
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.5 });
  if (!fine || reduced) return <span className={className}>{children}</span>;
  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    x.set(Math.max(-14, Math.min(14, (e.clientX - (r.left + r.width / 2)) * strength)));
    y.set(Math.max(-14, Math.min(14, (e.clientY - (r.top + r.height / 2)) * strength)));
  };
  const onLeave = () => { x.set(0); y.set(0); };
  return (
    <motion.span ref={ref} className={`magnetic ${className}`} style={{ x: sx, y: sy }} onMouseMove={onMove} onMouseLeave={onLeave}>
      {children}
    </motion.span>
  );
}
function HeartIcon({ size = 18, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}
function SoundIcon({ on }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H2v6h4l5 4V5z" fill="currentColor" stroke="none" />
      {on ? (<><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9.4 9.4 0 0 1 0 13" /></>) : (<><line x1="16" y1="9" x2="22" y2="15" /><line x1="22" y1="9" x2="16" y2="15" /></>)}
    </svg>
  );
}
function SunSVG({ className = '', face = true }) {
  const uidv = React.useId().replace(/[:]/g, '');
  const rays = Array.from({ length: 24 });
  return (
    <svg className={`sun-svg ${className}`} viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id={`sg-${uidv}`} cx="42%" cy="38%" r="75%">
          <stop offset="0%" stopColor="#FFF4D6" /><stop offset="38%" stopColor="#FFD84D" /><stop offset="100%" stopColor="#FFA53D" />
        </radialGradient>
        <filter id={`sb-${uidv}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="26" /></filter>
      </defs>
      <circle cx="200" cy="200" r="150" fill="#FFD84D" opacity="0.3" filter={`url(#sb-${uidv})`} />
      <g className="sun-rays" stroke="#FFD84D" strokeWidth="5" strokeLinecap="round" opacity="0.6">
        {rays.map((_, i) => (<line key={i} x1="200" y1="38" x2="200" y2={i % 2 ? 62 : 78} transform={`rotate(${i * 15} 200 200)`} />))}
      </g>
      <g className="sun-orbit">
        <path fill="#FF4FA3" transform="translate(196 26) scale(0.55)" d="M8 22 C 2 16, -3 12, -3 7 C-3 3,0 1,3 1 C5 1,7 2,8 4 C9 2,11 1,13 1 C16 1,19 3,19 7 C19 12,14 16,8 22 Z" />
      </g>
      <circle cx="200" cy="200" r="112" fill={`url(#sg-${uidv})`} />
      {face && (
        <g stroke="#191919" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.75">
          <path d="M162 186 q 12 -16 24 0" /><path d="M214 186 q 12 -16 24 0" /><path d="M172 224 q 28 26 56 0" />
        </g>
      )}
    </svg>
  );
}
function Grain() { return <div className="grain" aria-hidden="true" />; }
function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 130, damping: 30, mass: 0.4 });
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}
function Cursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.55 });
  const ry = useSpring(y, { stiffness: 380, damping: 32, mass: 0.55 });
  const [mode, setMode] = useState({ hover: false, label: '' });
  const modeRef = useRef(mode);
  useEffect(() => {
    document.documentElement.classList.add('has-cursor');
    const move = (e) => {
      x.set(e.clientX); y.set(e.clientY);
      const t = e.target instanceof Element
        ? e.target.closest('[data-cursor], a, button, input, select, textarea, [role="button"]')
        : null;
      const next = { hover: !!t, label: t ? t.getAttribute('data-cursor') || '' : '' };
      if (next.hover !== modeRef.current.hover || next.label !== modeRef.current.label) {
        modeRef.current = next;
        setMode(next);
      }
    };
    window.addEventListener('mousemove', move, { passive: true });
    return () => {
      window.removeEventListener('mousemove', move);
      document.documentElement.classList.remove('has-cursor');
    };
  }, [x, y]);
  return (
    <>
      <motion.div className="cursor-dot" style={{ x, y }} animate={{ scale: mode.label ? 0 : 1 }} aria-hidden="true" />
      <motion.div className={`cursor-ring ${mode.hover ? 'is-hover' : ''} ${mode.label ? 'is-label' : ''}`} style={{ x: rx, y: ry }} aria-hidden="true">
        <span>{mode.label}</span>
      </motion.div>
    </>
  );
}
function Interlude({ text, kicker }) {
  return (
    <Reveal className="interlude">
      <span className="interlude-star" aria-hidden="true">✶</span>
      <blockquote>{text}</blockquote>
      <p className="hand interlude-kicker">— {kicker}</p>
    </Reveal>
  );
}
function HeartBurst({ seed }) {
  const parts = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    id: i, dx: (Math.random() - 0.5) * 260, dy: -70 - Math.random() * 190,
    s: 0.7 + Math.random() * 1, r: (Math.random() - 0.5) * 70, d: 0.9 + Math.random() * 0.7,
    g: ['♥', '✶', '♡', '✷'][i % 4], c: ['#FFD84D', '#FF4FA3', '#FFF4D6'][i % 3],
  })), [seed]);
  return (
    <div className="hburst" aria-hidden="true">
      {parts.map((p) => (
        <motion.span key={`${seed}-${p.id}`} style={{ color: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: p.dx, y: p.dy, opacity: 0, scale: p.s, rotate: p.r }}
          transition={{ duration: p.d, ease: 'easeOut' }}>
          {p.g}
        </motion.span>
      ))}
    </div>
  );
}

/* ============================================================================
   9 · THE FRONT DOOR — petal-falling crossroads for Veru
   ========================================================================== */
function PetalCanvas({ reduced }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    if (!ctx) return undefined;
    const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0; let H = 0; let raf = 0; let running = true;
    let petals = [];
    const COLORS = ['#FFC7DA', '#FF9FC2', '#FFB7D0', '#FFE3EE', '#FF8FB8'];
    const make = (fromTop) => ({
      x: Math.random() * W,
      y: fromTop ? -24 * DPR : Math.random() * H,
      s: (5 + Math.random() * 9) * DPR,
      vy: (0.35 + Math.random() * 0.75) * DPR,
      ph: Math.random() * 6.283,
      sw: 0.4 + Math.random() * 0.9,
      rot: Math.random() * 6.283,
      rv: (Math.random() - 0.5) * 0.02,
      tf: 0.5 + Math.random() * 1.2,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      a: 0.5 + Math.random() * 0.5,
    });
    const size = () => {
      W = cv.width = Math.max(1, cv.offsetWidth * DPR);
      H = cv.height = Math.max(1, cv.offsetHeight * DPR);
    };
    const seed = () => {
      const n = Math.min(64, Math.max(26, Math.floor(cv.offsetWidth / 22)));
      petals = Array.from({ length: n }, () => make(false));
    };
    const drawPetal = (p, t) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const fl = 0.35 + 0.65 * Math.abs(Math.cos(t * 0.001 * p.tf + p.ph));
      ctx.scale(fl, 1);
      ctx.globalAlpha = p.a;
      const g = ctx.createLinearGradient(0, -p.s, 0, p.s);
      g.addColorStop(0, '#FFF0F6');
      g.addColorStop(1, p.c);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -p.s);
      ctx.bezierCurveTo(p.s * 0.85, -p.s * 0.45, p.s * 0.7, p.s * 0.55, 0, p.s);
      ctx.bezierCurveTo(-p.s * 0.7, p.s * 0.55, -p.s * 0.85, -p.s * 0.45, 0, -p.s);
      ctx.fill();
      ctx.restore();
    };
    const still = () => {
      ctx.clearRect(0, 0, W, H);
      petals.forEach((p) => drawPetal(p, 0));
    };
    const step = (t) => {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of petals) {
        p.y += p.vy;
        p.x += Math.sin(t * 0.001 * p.sw + p.ph) * 0.5 * DPR;
        p.rot += p.rv;
        if (p.y > H + 26 * DPR) Object.assign(p, make(true));
        drawPetal(p, t);
      }
      raf = requestAnimationFrame(step);
    };
    size(); seed();
    if (reduced) still();
    else raf = requestAnimationFrame(step);
    const onResize = () => { size(); seed(); if (reduced) still(); };
    const onVis = () => {
      if (reduced) return;
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; raf = requestAnimationFrame(step); }
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reduced]);
  return <canvas ref={ref} className="petals" aria-hidden="true" />;
}
function KittyCharm() {
  return (
    <svg viewBox="0 0 120 104" aria-hidden="true">
      <path d="M26 36 L16 8 L48 24 Z" fill="#fff" stroke="#5A2A40" strokeWidth="3" strokeLinejoin="round" />
      <path d="M27 30 L21 15 L38 24 Z" fill="#FFB7D0" />
      <path d="M94 36 L104 8 L72 24 Z" fill="#fff" stroke="#5A2A40" strokeWidth="3" strokeLinejoin="round" />
      <path d="M93 30 L99 15 L82 24 Z" fill="#FFB7D0" />
      <ellipse cx="60" cy="60" rx="46" ry="38" fill="#fff" stroke="#5A2A40" strokeWidth="3" />
      <g stroke="#5A2A40" strokeWidth="2" opacity="0.65" strokeLinecap="round">
        <path d="M4 58 L22 60" /><path d="M4 68 L22 66" />
        <path d="M98 60 L116 58" /><path d="M98 66 L116 68" />
      </g>
      <circle cx="32" cy="68" r="6" fill="#FFB7D0" opacity="0.85" />
      <circle cx="88" cy="68" r="6" fill="#FFB7D0" opacity="0.85" />
      <g stroke="#5A2A40" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M40 58 q 6 -8 12 0" />
        <path d="M68 58 q 6 -8 12 0" />
      </g>
      <ellipse cx="60" cy="64" rx="3.2" ry="2.4" fill="#FF8FB8" />
      <path d="M55 70 q 5 5 10 0" stroke="#5A2A40" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <g transform="translate(28 20) rotate(-18)">
        <ellipse cx="-9" cy="0" rx="9" ry="6.5" fill="#FF4FA3" />
        <ellipse cx="9" cy="0" rx="9" ry="6.5" fill="#FF4FA3" />
        <circle r="4" fill="#FFD1E0" stroke="#E76FA0" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
function GardenScene() {
  const flowers = [
    { x: 24, y: 72, s: 1, c: '#FF4FA3' },
    { x: 52, y: 84, s: 0.8, c: '#FF8FB8' },
    { x: 84, y: 68, s: 1.1, c: '#E76FA0' },
    { x: 118, y: 86, s: 0.9, c: '#FF4FA3' },
    { x: 150, y: 70, s: 1, c: '#FF8FB8' },
    { x: 184, y: 84, s: 0.85, c: '#E76FA0' },
    { x: 206, y: 68, s: 0.7, c: '#FF8FB8' },
  ];
  return (
    <svg className="gscene" viewBox="0 0 220 120" aria-hidden="true">
      <circle cx="188" cy="18" r="11" fill="#FFF6F9" stroke="#F7B8CF" strokeWidth="2" />
      <path d="M0 84 Q55 62 110 78 T220 74 L220 120 L0 120 Z" fill="#F9C3D8" />
      <path d="M0 96 Q70 78 140 92 T220 88 L220 120 L0 120 Z" fill="#F5A9C8" />
      {flowers.map((f, i) => (
        <g key={i} transform={`translate(${f.x} ${f.y}) scale(${f.s})`}>
          <g className="gflower" style={{ animationDelay: `${i * 0.35}s` }}>
            <path d="M0 2 C 2 10 -2 18 0 26" stroke="#8FCF9F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <ellipse cx="5" cy="16" rx="4.5" ry="2.2" fill="#8FCF9F" transform="rotate(24 5 16)" />
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 5.6} cy={Math.sin((a * Math.PI) / 180) * 5.6} r="4.2" fill={f.c} />
            ))}
            <circle r="3.1" fill="#FFF6F9" />
          </g>
        </g>
      ))}
    </svg>
  );
}
function PetalPoof({ seed }) {
  const parts = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    id: i, dx: (Math.random() - 0.5) * 300, dy: -60 - Math.random() * 200,
    s: 0.7 + Math.random() * 1.1, r: (Math.random() - 0.5) * 90, d: 0.9 + Math.random() * 0.7,
    g: ['✿', '❀', '♥', '✾'][i % 4], c: ['#FF4FA3', '#FF8FB8', '#E76FA0', '#FFC7DA'][i % 4],
  })), [seed]);
  return (
    <div className="gate-poof" aria-hidden="true">
      {parts.map((p) => (
        <motion.span key={`${seed}-${p.id}`} style={{ color: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: p.dx, y: p.dy, opacity: 0, scale: p.s, rotate: p.r }}
          transition={{ duration: p.d, ease: 'easeOut' }}>
          {p.g}
        </motion.span>
      ))}
    </div>
  );
}
function Gate({ reduced, soundOn, onToggleSound, onSpain, onGarden, playPop }) {
  const [leaving, setLeaving] = useState('');
  const [poof, setPoof] = useState(0);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const choose = useCallback((kind) => {
    if (leaving) return;
    playPop();
    setPoof((p) => p + 1);
    const go = kind === 'garden' ? onGarden : onSpain;
    if (reduced) { go(); return; }
    setLeaving(kind);
    timers.current.push(setTimeout(go, 640));
  }, [leaving, reduced, playPop, onGarden, onSpain]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '1') { e.preventDefault(); choose('garden'); }
      else if (e.key === '2') { e.preventDefault(); choose('spain'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choose]);
  const enter = (delay) => (reduced ? {} : {
    initial: { opacity: 0, y: 26 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease: EASE },
  });
  return (
    <div className={`gate ${leaving ? 'gate--leave' : ''}`}>
      <div className="gate-clouds" aria-hidden="true" />
      <PetalCanvas reduced={reduced} />
      <div className="gate-top">
        <motion.span className="gate-brand hand" {...enter(0.05)}>{MESSAGES.gate.brand}</motion.span>
        <button
          type="button"
          className={`sound-toggle ${soundOn ? 'is-on' : ''}`}
          onClick={onToggleSound}
          aria-pressed={soundOn}
          title={soundOn ? MESSAGES.ui.soundOn : MESSAGES.ui.soundOff}
        >
          <SoundIcon on={soundOn} />
          <span className="sound-label">{MESSAGES.ui.sound}</span>
          <span className="sound-bars" aria-hidden="true"><i /><i /><i /></span>
        </button>
      </div>
      <div className="gate-inner wrap">
        <motion.p className="gate-kicker" {...enter(0.12)}>{MESSAGES.gate.kicker}</motion.p>
        <motion.h1 className="hand gate-title" {...enter(0.2)}>{MESSAGES.gate.title}</motion.h1>
        <motion.p className="gate-sub" {...enter(0.3)}>{MESSAGES.gate.sub}</motion.p>
        <div className="doors">
          <motion.button
            type="button"
            className="door door--garden"
            style={{ rotate: reduced ? 0 : -1.4 }}
            initial={reduced ? false : { opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: EASE }}
            whileHover={reduced ? undefined : { y: -7, rotate: 0, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => choose('garden')}
            aria-label="Flower Field for my Veru — otevřít zahradu"
            data-cursor="do zahrady ♡"
          >
            <span className="tape door-tape" aria-hidden="true" />
            <span className="door-num" aria-hidden="true">01</span>
            <span className="kitty" aria-hidden="true">
              <KittyCharm />
              <span className="kitty-bubble hand">{MESSAGES.gate.bubble}</span>
            </span>
            <GardenScene />
            <span className="door-title">{MESSAGES.gate.gardenTitleA} <em className="hand">{MESSAGES.gate.gardenTitleB}</em></span>
            <span className="hand door-note">{MESSAGES.gate.gardenNote}</span>
            <span className="door-key" aria-hidden="true">{MESSAGES.gate.key1}</span>
          </motion.button>
          <motion.button
            type="button"
            className="door door--spain"
            style={{ rotate: reduced ? 0 : 1.6 }}
            initial={reduced ? false : { opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.52, ease: EASE }}
            whileHover={reduced ? undefined : { y: -7, rotate: 0, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => choose('spain')}
            aria-label="spain trip — vstoupit do deníku ze Španělska"
            data-cursor="do španělska ✈"
          >
            <span className="tape door-tape" aria-hidden="true" />
            <span className="door-num" aria-hidden="true">02</span>
            <span className="door-scene-spain" aria-hidden="true">
              <SunSVG className="ds-sun" />
              <span className="ds-ghost">96</span>
              <span className="ds-env">✉</span>
            </span>
            <span className="door-title door-title--spain">{MESSAGES.gate.spainTitle}</span>
            <span className="hand door-note">{MESSAGES.gate.spainNote}</span>
            <span className="door-key" aria-hidden="true">{MESSAGES.gate.key2}</span>
          </motion.button>
        </div>
        <motion.p className="hand gate-hint" {...enter(0.66)}>{MESSAGES.gate.hint}</motion.p>
      </div>
      {poof > 0 && <PetalPoof seed={poof} />}
    </div>
  );
}

/* ============================================================================
   10 · LIVE INK — the letter writes itself as she reads
   ========================================================================== */
function InkText({ text, className = '', speed = 0.02, delay = 0 }) {
  const reduced = useReducedMotion();
  const words = useMemo(() => String(text).split(' '), [text]);
  if (reduced) return <p className={className}>{text}</p>;
  return (
    <motion.p className={className} initial="hidden" whileInView="show"
      viewport={{ once: true, amount: 0.55 }}
      variants={{ show: { transition: { staggerChildren: speed, delayChildren: delay } } }}>
      {words.map((w, i) => (
        <motion.span key={i} className="ink-w"
          variants={{
            hidden: { opacity: 0, y: '0.3em', filter: 'blur(3px)' },
            show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.34, ease: 'easeOut' } },
          }}>
          {w}{i < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </motion.p>
  );
}

/* ============================================================================
   11 · PHOTOS — fallback, pressed clusters, gallery, lightbox
   ========================================================================== */
function PhotoFallback({ photo, big = false }) {
  return (
    <div className={`ph-fallback ${big ? 'ph-fallback--big' : ''}`} role="img" aria-label={altFor(photo)} title={photo.src}>
      <SunSVG className="ph-fallback-sun" />
      <p className="ph-fallback-num">№ {pad2(photo.number)}</p>
      <p className="hand ph-fallback-note">{big ? MESSAGES.gallery.fallback : `${MESSAGES.ui.photoFallbackTitle} ♡`}</p>
      {big && <p className="ph-fallback-path">{photo.src}</p>}
    </div>
  );
}
function PhotoImg({ photo }) {
  const [state, setState] = useState('loading');
  if (state === 'error') return <PhotoFallback photo={photo} />;
  return (
    <img src={photo.src} alt={altFor(photo)} loading="lazy" decoding="async" draggable={false}
      className={state === 'ok' ? 'is-loaded' : ''} onLoad={() => setState('ok')} onError={() => setState('error')} />
  );
}
function PressedCluster({ set, onOpen }) {
  const reduced = useReducedMotion();
  const rots = [-4, 2.5, -2];
  return (
    <div className="press">
      {set.ids.map((id, i) => {
        const photo = PHOTOS[id - 1];
        return (
          <motion.button
            type="button"
            key={id}
            className="press-pol"
            style={{ rotate: reduced ? 0 : rots[i % 3] }}
            initial={reduced ? false : { opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: i * 0.12, ease: EASE }}
            whileHover={reduced ? undefined : { scale: 1.05, rotate: 0, y: -6 }}
            onClick={() => onOpen(photo)}
            aria-label={`Otevřít fotografii ${photo.number}`}
            data-cursor={MESSAGES.ui.open}
          >
            <span className={`tape ${i % 2 ? 'tape--pink' : ''}`} aria-hidden="true" />
            <span className="press-media"><PhotoImg photo={photo} /></span>
            <span className="hand press-note">{set.notes[i] || `vzpomínka № ${pad2(id)}`}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
const LAYOUT = [
  { s: 7, r: 1.45, t: 0, o: 0 }, { s: 5, r: 0.82, t: 1.1, o: 2.2, pol: true },
  { s: 4, r: 0.8, t: -0.8, o: 0 }, { s: 4, r: 0.8, t: 0, o: 1.4 }, { s: 4, r: 0.8, t: 0.9, o: 0.4, pol: true },
  { s: 6, r: 1.2, t: 0, o: 1 }, { s: 6, r: 1.2, t: -0.7, o: 0 },
  { s: 5, r: 0.85, t: 0, o: 0, pol: true }, { s: 7, r: 1.5, t: 0.6, o: 1.6 },
  { s: 12, r: 2.3, t: 0, o: 0 },
  { s: 4, r: 0.78, t: -1, o: 0.8 }, { s: 8, r: 1.6, t: 0, o: 0 },
  { s: 8, r: 1.6, t: 0, o: 1.2 }, { s: 4, r: 0.8, t: 1.2, o: 0, pol: true },
  { s: 5, r: 0.85, t: -0.9, o: 0 }, { s: 7, r: 1.45, t: 0, o: 1.8 },
  { s: 6, r: 1.05, t: 0.8, o: 0, pol: true }, { s: 6, r: 1.05, t: 0, o: 1 },
  { s: 7, r: 1.5, t: 0, o: 0.6 }, { s: 5, r: 0.82, t: -1.1, o: 0 },
  { s: 4, r: 0.8, t: 0, o: 1.2, pol: true }, { s: 4, r: 0.8, t: 0.8, o: 0 }, { s: 4, r: 0.8, t: 0, o: 0.7 },
  { s: 12, r: 2.2, t: 0, o: 0 },
];
function GalleryCard({ photo, index, onOpen }) {
  const reduced = useReducedMotion();
  const l = LAYOUT[index % LAYOUT.length];
  const label = `Otevřít fotografii ${photo.number}${photo.title ? ` — ${photo.title}` : ''}`;
  return (
    <motion.button
      type="button"
      className={`g-card ${l.pol ? 'g-card--pol' : ''}`}
      data-s={String(l.s)}
      style={{ rotate: reduced ? 0 : l.t, '--o': l.o }}
      initial={reduced ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.75, delay: (index % 3) * 0.07, ease: EASE }}
      whileHover={reduced ? undefined : { y: -8, scale: 1.025, rotate: 0 }}
      onClick={() => onOpen(photo)}
      aria-label={label}
      data-cursor={MESSAGES.ui.open}
    >
      {l.pol && <span className={`tape ${index % 2 ? 'tape--pink' : ''}`} aria-hidden="true" />}
      <span className="g-media" style={{ aspectRatio: String(l.r) }}>
        <PhotoImg photo={photo} />
        <span className="g-num" aria-hidden="true">{pad2(photo.number)}</span>
        <span className="g-overlay" aria-hidden="true">
          <span className="g-overlay-num">№ {pad2(photo.number)}</span>
          {photo.title && <span className="g-overlay-title">{photo.title}</span>}
          {photo.location && <span className="g-overlay-loc">✶ {photo.location}</span>}
          <span className="g-overlay-cta">{MESSAGES.ui.open} ↗</span>
        </span>
      </span>
      {l.pol && (
        <span className="g-caption hand" aria-hidden="true">
          {photo.title || `vzpomínka № ${pad2(photo.number)}`}
        </span>
      )}
    </motion.button>
  );
}
function GalleryGrid({ photos, onOpen }) {
  return (
    <div className="g-grid">
      {photos.map((p, i) => (<GalleryCard key={p.id} photo={p} index={i} onOpen={onOpen} />))}
    </div>
  );
}
function Lightbox({ list, index, onNav, onClose }) {
  const photo = list[index];
  const [dir, setDir] = useState(1);
  const [imgError, setImgError] = useState(false);
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const total = list.length;
  useBodyLock(true);
  const go = useCallback((d) => {
    setDir(d);
    setImgError(false);
    onNav((index + d + total) % total);
  }, [index, total, onNav]);
  useEffect(() => { setImgError(false); }, [index]);
  useEffect(() => {
    [index - 1, index + 1].forEach((i) => {
      const p = list[(i + total) % total];
      if (p) { const im = new Image(); im.src = p.src; }
    });
  }, [index, list, total]);
  useEffect(() => {
    const prevFocus = document.activeElement;
    if (closeRef.current) closeRef.current.focus();
    return () => { if (prevFocus && prevFocus.focus) prevFocus.focus(); };
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'Tab') {
        const nodes = dialogRef.current ? dialogRef.current.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])') : [];
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose, onNav, total]);
  const variants = {
    enter: (d) => ({ x: d * 70, opacity: 0, scale: 0.985 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (d) => ({ x: -d * 70, opacity: 0, scale: 0.985 }),
  };
  return (
    <motion.div ref={dialogRef} className="lb" role="dialog" aria-modal="true" aria-label={MESSAGES.ui.lbLabel}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="lb-top">
        <span className="lb-counter">{pad2(index + 1)} <em>/</em> {pad2(total)}</span>
        <button ref={closeRef} type="button" className="lb-close" onClick={onClose} data-cursor="✕">
          {MESSAGES.ui.close} <span aria-hidden="true">✕</span>
        </button>
      </div>
      <button type="button" className="lb-nav lb-nav--prev" onClick={() => go(-1)} aria-label={MESSAGES.ui.prev} data-cursor="←">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
      </button>
      <AnimatePresence custom={dir} mode="popLayout" initial={false}>
        <motion.figure key={photo.id} className="lb-figure" custom={dir} variants={variants}
          initial="enter" animate="center" exit="exit" transition={{ duration: 0.45, ease: EASE }}
          drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.18}
          onDragEnd={(e, info) => {
            if (info.offset.x < -80 || info.velocity.x < -500) go(1);
            else if (info.offset.x > 80 || info.velocity.x > 500) go(-1);
          }}>
          <div className="lb-imgwrap">
            {imgError ? (<PhotoFallback photo={photo} big />) : (
              <img src={photo.src} alt={altFor(photo)} draggable={false} onError={() => setImgError(true)} className="lb-img" />
            )}
          </div>
          <figcaption className="lb-caption">
            <span className="lb-num">№ {pad2(photo.number)}</span>
            <span className="lb-title">{photo.title || MESSAGES.gallery.defaultCaption}</span>
            {photo.location && <span className="lb-loc">✶ {photo.location}</span>}
            {photo.caption && <span className="lb-cap">{photo.caption}</span>}
          </figcaption>
        </motion.figure>
      </AnimatePresence>
      <button type="button" className="lb-nav lb-nav--next" onClick={() => go(1)} aria-label={MESSAGES.ui.next} data-cursor="→">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
      </button>
      <p className="lb-hint" aria-hidden="true">{MESSAGES.ui.lbHint}</p>
    </motion.div>
  );
}

/* ============================================================================
   12 · HOLD-TO-OPEN — the tender unsealing ritual
   ========================================================================== */
function HoldButton({ onDone, instant, label, doneLabel }) {
  const [p, setP] = useState(0);
  const [done, setDone] = useState(false);
  const raf = useRef(0);
  const t0 = useRef(0);
  const holding = useRef(false);
  const doneRef = useRef(false);
  const stop = () => {
    holding.current = false;
    cancelAnimationFrame(raf.current);
    if (!doneRef.current) setP(0);
  };
  const tick = () => {
    if (!holding.current) return;
    const el = Math.min(1, (performance.now() - t0.current) / 1200);
    setP(el);
    if (el >= 1) {
      holding.current = false;
      doneRef.current = true;
      setDone(true);
      onDone();
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (doneRef.current) return;
    if (instant) { doneRef.current = true; setDone(true); onDone(); return; }
    if (holding.current) return;
    holding.current = true;
    t0.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const C = 2 * Math.PI * 26;
  return (
    <button
      type="button"
      className={`holdbtn ${done ? 'is-done' : ''}`}
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(); } }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
      aria-label={done ? doneLabel : label}
      data-cursor={done ? '♡' : 'drž'}
    >
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="26" className="hold-track" />
        <circle cx="30" cy="30" r="26" className="hold-fill" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - (done ? 1 : p)) }} />
      </svg>
      <span className="hold-core" aria-hidden="true">{done ? '♥' : '✉'}</span>
      <span className="hold-text hand">{done ? doneLabel : p > 0 ? 'drž… ještě chvilku' : label}</span>
    </button>
  );
}
function CapsuleModal({ env, opened, onOpened, onClose, onPhoto, instant }) {
  const [phase, setPhase] = useState(opened ? 'open' : 'sealed');
  const closeRef = useRef(null);
  const boxRef = useRef(null);
  useBodyLock(true);
  useEffect(() => {
    const prev = document.activeElement;
    if (closeRef.current) closeRef.current.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'Tab') {
        const nodes = boxRef.current ? boxRef.current.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])') : [];
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  }, [onClose]);
  const finish = () => { setPhase('open'); onOpened(env.id); };
  return (
    <motion.div className="cm-layer" role="dialog" aria-modal="true" aria-label={env.label}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div ref={boxRef} className="envmodal" initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} transition={{ duration: 0.5, ease: EASE }}>
        <button ref={closeRef} type="button" className="xbtn" onClick={onClose} aria-label={MESSAGES.ui.close}>✕</button>
        <p className="em-kicker hand">otevři, až…</p>
        <h3 className="em-title">{env.label}</h3>
        {phase === 'sealed' ? (
          <div className="em-sealed">
            <div className="em-env" aria-hidden="true"><span className="em-flap" /><span className="em-wax">♥</span></div>
            <HoldButton onDone={finish} instant={instant} label="drž a nepouštěj — pečeť povolí" doneLabel="otevřeno ♡" />
            <p className="em-hint hand">pomaloučku. jako doopravdy.</p>
          </div>
        ) : (
          <motion.div className="em-letter"
            initial={instant ? false : { clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            transition={{ duration: 0.8, ease: EASE }}>
            <span className="wax-mini em-letter-wax" aria-hidden="true"><HeartIcon size={14} /></span>
            <InkText className="em-text" text={env.message} speed={0.03} />
            <div className="em-photos">
              {env.photoIds.map((id) => (
                <button type="button" key={id} className="em-thumb" onClick={() => onPhoto(id)}
                  aria-label={`Otevřít fotografii ${id}`} data-cursor={MESSAGES.ui.open}>
                  <span className="em-thumb-media"><PhotoImg photo={PHOTOS[id - 1]} /></span>
                  <span>№ {pad2(id)}</span>
                </button>
              ))}
            </div>
            <p className="em-sign hand">— vždycky tvůj {SITE.senderName || '♡'}</p>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ============================================================================
   13 · SECTIONS
   ========================================================================== */
function Nav({ active, soundOn, onToggleSound, onOpenMenu }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30);
    fn();
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);
  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
      <a className="nav-brand" href="#obalka">Veronika <HeartIcon size={11} className="nav-heart" /> España</a>
      <nav className="nav-links" aria-label={MESSAGES.ui.navLabel}>
        {NAV_LINKS.map((l) => (
          <a key={l.id} href={`#${l.id}`} className={active === l.id ? 'is-active' : ''}>
            {l.label}
            {active === l.id && <motion.span layoutId="nav-dot" className="nav-dot" aria-hidden="true" />}
          </a>
        ))}
      </nav>
      <div className="nav-right">
        <button type="button" className={`sound-toggle ${soundOn ? 'is-on' : ''}`} onClick={onToggleSound}
          aria-pressed={soundOn} title={soundOn ? MESSAGES.ui.soundOn : MESSAGES.ui.soundOff}>
          <SoundIcon on={soundOn} />
          <span className="sound-label">{MESSAGES.ui.sound}</span>
          <span className="sound-bars" aria-hidden="true"><i /><i /><i /></span>
        </button>
        <button type="button" className="nav-burger" onClick={onOpenMenu} aria-label={MESSAGES.ui.menuOpen}><span /><span /></button>
      </div>
    </header>
  );
}
function MenuOverlay({ onClose, active }) {
  useBodyLock(true);
  const jump = (e, id) => {
    e.preventDefault();
    onClose();
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 380);
  };
  return (
    <motion.div className="menu" role="dialog" aria-modal="true" aria-label={MESSAGES.ui.menuHand}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="menu-top">
        <span className="nav-brand">Veronika <HeartIcon size={11} className="nav-heart" /> España</span>
        <button type="button" className="menu-close" onClick={onClose} aria-label={MESSAGES.ui.menuClose}>✕</button>
      </div>
      <p className="hand menu-hand">{MESSAGES.ui.menuHand}</p>
      <nav className="menu-links" aria-label={MESSAGES.ui.navLabel}>
        {NAV_LINKS.map((l, i) => (
          <motion.a key={l.id} href={`#${l.id}`} onClick={(e) => jump(e, l.id)}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 + i * 0.06, duration: 0.5, ease: EASE }}
            className={active === l.id ? 'is-active' : ''}>
            <em>{pad2(i + 1)}</em>{l.label}
          </motion.a>
        ))}
      </nav>
      <p className="menu-foot hand">96 vzpomínek a jeden dopis čekají ♡</p>
    </motion.div>
  );
}
function HeroEnvelope({ opened, onBreak, reduced }) {
  const [burst, setBurst] = useState(0);
  const timers = useRef([]);
  const [opening, setOpening] = useState(false);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const isOpen = opened || opening;
  const breakSeal = () => {
    if (isOpen) return;
    setBurst((b) => b + 1);
    if (reduced) { onBreak(); return; }
    setOpening(true);
    timers.current.push(setTimeout(() => onBreak(), 1400));
  };
  return (
    <div className="envzone">
      <div className="env">
        <div className="env-back" />
        <motion.div className="env-letter" initial={false}
          animate={isOpen ? { y: -150 } : { y: 0 }} transition={{ duration: 0.7, delay: opening ? 0.45 : 0, ease: EASE }}>
          <span className="env-letter-line" /><span className="env-letter-line" /><span className="env-letter-line" /><span className="env-letter-line short" />
        </motion.div>
        <motion.div className="env-flap" initial={false}
          animate={isOpen ? { rotateX: -178 } : { rotateX: 0 }} transition={{ duration: 0.6, ease: EASE }} />
        <div className="env-front">
          <span className="hand env-address">{MESSAGES.hero.address}</span>
          <span className="env-stamp" aria-hidden="true"><SunSVG className="env-stamp-sun" face={false} /><em>{MESSAGES.hero.stamp}</em></span>
        </div>
        <div className="env-sealwrap">
          <motion.div initial={false} animate={isOpen ? { scale: 0, opacity: 0, rotate: 20 } : { scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 0.4 }}>
            <motion.button type="button" className="env-seal" onClick={breakSeal}
              aria-label={MESSAGES.hero.sealLabel} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }} data-cursor="rozlom ♡">
              <HeartIcon size={22} />
            </motion.button>
          </motion.div>
        </div>
        {burst > 0 && <HeartBurst seed={burst} />}
      </div>
      <AnimatePresence mode="wait">
        {opened ? (
          <motion.div key="open" className="env-after" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="hand env-opened-note">{MESSAGES.hero.openedNote}</p>
            <a className="btn btn--big" href="#dopis" data-cursor="číst">{MESSAGES.hero.readCue}</a>
          </motion.div>
        ) : (
          <motion.p key="sealed" className="hand env-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {opening ? '…' : MESSAGES.hero.sealHint}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
function Hero({ reduced, isMobile, pointerRef, onOpenById, heroRef, heroActive, opened, onBreak }) {
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const fallback = (
    <div className="hero-fallback" aria-hidden="true">
      <SunSVG className="hf-sun" />
    </div>
  );
  return (
    <section id="obalka" className="hero" ref={heroRef} aria-label="Úvodní obálka">
      <div className="hero-canvas">
        <HeroCanvas active={heroActive} reduced={reduced} isMobile={isMobile} pointerRef={pointerRef} onOpenById={onOpenById} fallback={fallback} />
      </div>
      <div className="hero-scrim" aria-hidden="true" />
      <motion.div className="wrap hero-grid" style={reduced ? undefined : { y: copyY, opacity: copyOpacity }}>
        <div className="hero-copy">
          <Reveal><p className="hero-overline">{MESSAGES.hero.overline}</p></Reveal>
          <h1 className="hero-title">
            <span className="ht-mask"><Reveal y={60} delay={0.1}><span className="ht-line ht-line--1">VERONIKA<span className="ht-apos">'</span>S</span></Reveal></span>
            <span className="ht-mask"><Reveal y={60} delay={0.22}><span className="ht-line ht-line--2">ESPAÑA</span></Reveal></span>
          </h1>
          <Reveal delay={0.35}><p className="hero-subtitle">{MESSAGES.hero.subtitle}</p></Reveal>
          <Reveal delay={0.45}><p className="hero-intro">{MESSAGES.hero.intro}</p></Reveal>
          <Reveal delay={0.55}><p className="hand hero-ps">{MESSAGES.hero.ps}</p></Reveal>
        </div>
        <Reveal delay={0.3} className="hero-envwrap">
          <HeroEnvelope opened={opened} onBreak={onBreak} reduced={reduced} />
        </Reveal>
      </motion.div>
    </section>
  );
}
function LetterSection({ onOpen }) {
  return (
    <section id="dopis" className="lettersec">
      <div className="wrap">
        <Reveal><Overline>{MESSAGES.letter.overline}</Overline></Reveal>
        <Reveal delay={0.08}><h2 className="sec-title sec-title--big">{MESSAGES.letter.titleA}<em>{MESSAGES.letter.titleB}</em></h2></Reveal>
        <Reveal delay={0.16}><p className="hand sec-hand">{MESSAGES.letter.sub}</p></Reveal>

        <div className="lp">
          <Reveal className="lp-page">
            <span className="tape lp-tape" aria-hidden="true" />
            <p className="lp-label hand">{MESSAGES.letter.pages[0]}</p>
            <p className="hand lp-salute">{MESSAGES.letter.salute}</p>
            <InkText className="lp-text lp-lead" text={MESSAGES.letter.p1} speed={0.022} />
            <PressedCluster set={PRESS_SETS[0]} onOpen={onOpen} />
          </Reveal>

          <div className="lp-divider" aria-hidden="true">✶</div>

          <Reveal className="lp-page">
            <span className="tape tape--pink lp-tape" aria-hidden="true" />
            <p className="lp-label hand">{MESSAGES.letter.pages[1]}</p>
            <p className="hand lp-handline">{MESSAGES.letter.hand2}</p>
            <InkText className="lp-text" text={MESSAGES.letter.p2} speed={0.022} />
            <PressedCluster set={PRESS_SETS[1]} onOpen={onOpen} />
            <InkText className="lp-text" text={MESSAGES.letter.p3} speed={0.02} />
          </Reveal>

          <div className="lp-divider" aria-hidden="true">✶</div>

          <Reveal className="lp-page">
            <span className="tape lp-tape" aria-hidden="true" />
            <p className="lp-label hand">{MESSAGES.letter.pages[2]}</p>
            <InkText className="lp-text" text={MESSAGES.letter.p4} speed={0.022} />
            <PressedCluster set={PRESS_SETS[2]} onOpen={onOpen} />
            <InkText className="lp-text" text={MESSAGES.letter.p5} speed={0.022} />
            <p className="hand lp-ps"><span className="lp-ps-tilt">{MESSAGES.letter.ps}</span></p>
            <div className="lp-sign">
              <p>{MESSAGES.letter.sign}</p>
              <p className="hand lp-name">{SITE.senderName || MESSAGES.letter.signFallback}</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
function Gallery({ onOpen }) {
  const [query, setQuery] = useState('');
  const q = norm(query.trim());
  const filtered = useMemo(() => PHOTOS.filter((p) => !q || photoMatches(p, q)), [q]);
  const reset = () => setQuery('');
  const open = (p) => onOpen(filtered.length && q ? filtered : PHOTOS, Math.max(0, (q ? filtered : PHOTOS).findIndex((x) => x.id === p.id)));
  return (
    <section id="vzpominky" className="gallery">
      <div className="wrap">
        <div className="gallery-head">
          <span className="gallery-ghost" aria-hidden="true">96</span>
          <Reveal><Overline>{MESSAGES.gallery.overline}</Overline></Reveal>
          <Reveal delay={0.08}><h2 className="sec-title sec-title--big">{MESSAGES.gallery.titleA}<em>{MESSAGES.gallery.titleB}</em></h2></Reveal>
          <Reveal delay={0.16}><p className="sec-sub">{MESSAGES.gallery.sub}</p></Reveal>
        </div>
        <div className="g-controls">
          <form className="g-search" role="search" onSubmit={(e) => e.preventDefault()}>
            <svg className="g-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
            <input id="photo-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={MESSAGES.gallery.searchLabel} aria-label={MESSAGES.gallery.searchLabel} autoComplete="off" />
            {query && <button type="button" className="g-clear" onClick={reset} aria-label="Vymazat hledání">✕</button>}
          </form>
          {q && <button type="button" className="g-reset" onClick={reset}>✕ {MESSAGES.gallery.reset}</button>}
        </div>
        <p className="g-count" aria-live="polite">
          {q ? MESSAGES.gallery.found : MESSAGES.gallery.shown}: <strong>{filtered.length}</strong> {vzpominkyWord(filtered.length)}
          {q && <span className="g-count-total"> / {SITE.photoCount}</span>}
        </p>
        {filtered.length === 0 ? (
          <div className="g-empty">
            <SunSVG className="g-empty-sun" />
            <p className="g-empty-title">{MESSAGES.gallery.emptyTitle}</p>
            <p className="g-empty-sub">{MESSAGES.gallery.emptySub}</p>
            <button type="button" className="btn btn--yellow" onClick={reset}>{MESSAGES.gallery.reset}</button>
          </div>
        ) : q ? (
          <GalleryGrid photos={filtered} onOpen={open} />
        ) : (
          <>
            <GalleryGrid photos={PHOTOS.slice(0, 24)} onOpen={open} />
            <Interlude text={MESSAGES.interlude1.text} kicker={MESSAGES.interlude1.kicker} />
            <GalleryGrid photos={PHOTOS.slice(24, 60)} onOpen={open} />
            <Interlude text={MESSAGES.interlude2.text} kicker={MESSAGES.interlude2.kicker} />
            <GalleryGrid photos={PHOTOS.slice(60, 96)} onOpen={open} />
          </>
        )}
        <p className="hand g-hint">{MESSAGES.gallery.hint}</p>
      </div>
    </section>
  );
}
function ReplyDesk({ addNote, updateNote, playPop, playOpen, showToast, submitted = false }) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState(submitted ? 'sent' : 'idle');
  const [shake, setShake] = useState(0);
  const [burst, setBurst] = useState(0);
  const noteId = useRef(null);
  const taRef = useRef(null);
  const ch = replyChannel();
  const trimmed = text.trim();
  const guard = () => {
    if (trimmed.length >= 2) return true;
    setShake((s) => s + 1);
    showToast('Napiš mi aspoň pár slov ♡');
    if (taRef.current) taRef.current.focus();
    return false;
  };
  const handleFormSubmit = (e) => {
    if (!guard() || status === 'sending') {
      e.preventDefault();
      return;
    }
    if (ch === 'manual') {
      e.preventDefault();
      addNote({ text: trimmed, kind: 'reply', status: 'saved' });
      setStatus('saved'); playPop(); setText(''); setBurst((b) => b + 1);
      showToast(MESSAGES.ui.notePacked);
      return;
    }
    if (!navigator.onLine) {
      e.preventDefault();
      addNote({ text: trimmed, kind: 'reply', status: 'queued' });
      setStatus('queued'); setText('');
      showToast('Jsi offline — vzkaz poletí, jakmile bude signál.');
      return;
    }

    // Allow the browser to POST the named form fields directly to the
    // FormSubmit private-token endpoint. The server then redirects to _next.
    const id = addNote({ text: trimmed, kind: 'reply', status: 'sending' });
    noteId.current = id;
    setStatus('sending');
  };
  const viaWhatsApp = () => {
    if (!guard()) return;
    if (!REPLY.whatsapp) {
      showToast('WhatsApp ještě není nastavený — vzkaz zatím zabalím do kapsle.');
      addNote({ text: trimmed, kind: 'reply', status: 'saved' });
      setText(''); setStatus('saved');
      return;
    }
    const digits = REPLY.whatsapp.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(trimmed)}`, '_blank', 'noopener');
    addNote({ text: trimmed, kind: 'reply', status: 'wa' });
    setText(''); setStatus('idle'); playPop();
  };
  const viaMail = () => {
    if (!guard()) return;
    if (!REPLY.email) {
      showToast('E-mail ještě není nastavený — vzkaz zatím zabalím do kapsle.');
      addNote({ text: trimmed, kind: 'reply', status: 'saved' });
      setText(''); setStatus('saved');
      return;
    }
    window.location.href = `mailto:${REPLY.email}?subject=${encodeURIComponent(REPLY.subject)}&body=${encodeURIComponent(trimmed)}`;
    addNote({ text: trimmed, kind: 'reply', status: 'mail' });
    setText(''); setStatus('idle'); playPop();
  };
  const copyMine = async () => {
    if (!guard()) return;
    try { await navigator.clipboard.writeText(trimmed); showToast('Zkopírováno ♡ můžeš mi to poslat kdekoliv.'); }
    catch (e) { showToast(MESSAGES.ui.copyFail); }
  };
  const retry = async () => {
    if (!noteId.current || status === 'sending') return;
    setStatus('sending');
    updateNote(noteId.current, { status: 'sending' });
    try {
      const n = noteId.current;
      await deliverMessage(trimmed || '');
      updateNote(n, { status: 'delivered' });
      setStatus('sent'); playOpen();
    } catch (e) {
      updateNote(noteId.current, { status: 'error' });
      setStatus('error');
    }
  };
  return (
    <section id="napsat" className="reply">
      <div className="wrap">
        <Reveal><Overline>03 — Napiš mi zpátky</Overline></Reveal>
        <Reveal delay={0.08}><h2 className="sec-title sec-title--big">Tvůj dopis <em>ke mně</em></h2></Reveal>
        <Reveal delay={0.14}>
          <p className="sec-sub">
            {ch === 'manual'
              ? 'Napiš mi cokoliv — co tě rozesmálo, co ti chybí, co si přeješ. Uložím to do naší kapsle a jedním ťuknutím mi to můžeš poslat přes WhatsApp nebo e-mail.'
              : 'Napiš mi cokoliv — co tě rozesmálo, co ti chybí, co si přeješ. Odešle se mi to přímo do schránky. Čtu to jen já.'}
          </p>
        </Reveal>
        <Reveal delay={0.2}>
          <motion.form
            id="reply-form"
            key={shake}
            className="postcard"
            action={`https://formsubmit.co/${REPLY.formSubmitToken || REPLY.email}`}
            method="POST"
            onSubmit={handleFormSubmit}
            animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <input type="hidden" name="name" value="Veronika ♡" />
            <input type="hidden" name="_subject" value={REPLY.subject} />
            <input type="hidden" name="_template" value="table" />
            <input type="hidden" name="_captcha" value="false" />
            <input type="hidden" name="_next" value="https://myveronika.vercel.app/?sent=1#napsat" />
            <input type="hidden" name="_url" value="https://myveronika.vercel.app/" />
            <span className="tape pc-tape" aria-hidden="true" />
            <div className="pc-left">
              <label className="pc-label hand" htmlFor="reply-text">milý můj,</label>
              <textarea
                id="reply-text"
                ref={taRef}
                className="pc-text"
                name="message"
                required
                value={text}
                maxLength={600}
                onChange={(e) => { setText(e.target.value); if (status !== 'idle' && status !== 'sending') setStatus('idle'); }}
                placeholder="Napiš mi pár řádků… třeba jen jednu větu. I ta mi udělá den."
                aria-label="Text vzkazu pro přítele"
              />
              <div className="pc-meta">
                <span className="pc-count">{text.length} / 600</span>
                <span className="pc-privacy">✶ čte to jen on</span>
              </div>
            </div>
            <div className="pc-right" aria-hidden="true">
              <span className="pc-stamp"><SunSVG className="pc-stamp-sun" face={false} /><em>POŠTA LÁSKY</em></span>
              <span className="pc-addr hand">pro: mého kluka ♡</span>
              <span className="pc-addr hand">od: Veroniky</span>
              <span className="pc-lines"><i /><i /><i /></span>
            </div>
            {burst > 0 && <HeartBurst seed={burst} />}
          </motion.form>
        </Reveal>
        <div className="reply-actions">
          <motion.button type="submit" form="reply-form" className="btn btn--big" whileTap={{ scale: 0.94 }}
            disabled={status === 'sending'} data-cursor="odeslat">
            {status === 'sending' ? 'Letí to… ✈' : ch === 'manual' ? 'Zabalit do kapsle ♡' : 'Odeslat ♡'}
          </motion.button>
          <button type="button" className="btn btn--ghost" onClick={viaWhatsApp}>Přes WhatsApp</button>
          <button type="button" className="btn btn--ghost" onClick={viaMail}>E-mailem</button>
          <button type="button" className="btn btn--ghost" onClick={copyMine}>Zkopírovat</button>
        </div>
        <div className="reply-status" aria-live="polite">
          {status === 'sent' && (
            <motion.div className="rs rs--ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <b>Doručeno ♡</b> Přistálo mi to rovnou do schránky. Díky. Fakt.
              <button type="button" className="rs-link" onClick={() => { setStatus('idle'); if (taRef.current) taRef.current.focus(); }}>napsat další →</button>
            </motion.div>
          )}
          {status === 'saved' && (
            <motion.div className="rs rs--info" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <b>Zabaleno ♡</b> Vzkaz čeká dole v kapsli — a tlačítka výše mi ho umí poslat.
            </motion.div>
          )}
          {status === 'queued' && (
            <motion.div className="rs rs--warn" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <b>Čeká na signál.</b> Jakmile budeš online, poletí to samo.
            </motion.div>
          )}
          {status === 'error' && (
            <motion.div className="rs rs--err" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <b>Nepodařilo se odeslat.</b> Vzkaz je bezpečně v kapsli.
              <button type="button" className="rs-link" onClick={retry}>Zkusit znovu</button>
              <button type="button" className="rs-link" onClick={viaWhatsApp}>poslat přes WhatsApp →</button>
            </motion.div>
          )}
          {(status === 'idle' || status === 'sending') && (
            <p className="reply-hint hand">{ch === 'manual' ? 'vzkaz se vždycky uloží do kapsle — o nic nepřijdeš ♡' : 'doručí se přímo do mé schránky ♡'}</p>
          )}
        </div>
      </div>
    </section>
  );
}
function NoteItem({ note, onDelete, onRetry, showToast }) {
  const [open, setOpen] = useState(false);
  const meta = STATUS_META[note.status] || STATUS_META.saved;
  const copy = async () => {
    try { await navigator.clipboard.writeText(note.text); showToast(MESSAGES.ui.copied); }
    catch (e) { showToast(MESSAGES.ui.copyFail); }
  };
  return (
    <motion.li className="note" layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.4, ease: EASE }}>
      <button type="button" className="note-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        aria-label={open ? MESSAGES.ui.collapse : MESSAGES.ui.expand}>
        <span className={`note-kind ${note.kind === 'reply' ? 'is-reply' : ''}`}>
          {note.kind === 'reply' ? MESSAGES.capsule.kindReply : MESSAGES.capsule.kindNote}
        </span>
        <span className="note-preview hand">{note.text}</span>
        <span className="note-date">{csDate(note.ts)}</span>
        <span className={`chip-status tone-${meta.tone}`}>{meta.label}</span>
        <span className={`note-caret ${open ? 'is-open' : ''}`} aria-hidden="true">▾</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="note-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            <p className="note-text hand">{note.text}</p>
            <div className="note-actions">
              <button type="button" className="nbtn" onClick={copy}>{MESSAGES.ui.copyNote}</button>
              {(note.status === 'error' || note.status === 'queued') && (
                <button type="button" className="nbtn nbtn--pink" onClick={() => onRetry(note)}>{MESSAGES.ui.retry}</button>
              )}
              <button type="button" className="nbtn nbtn--danger" onClick={() => onDelete(note.id)}>{MESSAGES.ui.del}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
function CapsuleSection({ notes, addNote, deleteNote, retryNote, showToast, openedEnvelopes, onOpened, onPhoto, reduced }) {
  const [activeEnv, setActiveEnv] = useState(null);
  const [quick, setQuick] = useState('');
  const packQuick = () => {
    const t = quick.trim();
    if (t.length < 2) { showToast('Napiš aspoň pár slov ♡'); return; }
    addNote({ text: t, kind: 'note', status: 'saved' });
    setQuick('');
    showToast(MESSAGES.ui.notePacked);
  };
  return (
    <section id="kapsle" className="capsule">
      <div className="wrap">
        <Reveal><Overline>{MESSAGES.capsule.overline}</Overline></Reveal>
        <Reveal delay={0.08}><h2 className="sec-title sec-title--big">{MESSAGES.capsule.titleA}<em>{MESSAGES.capsule.titleB}</em></h2></Reveal>
        <Reveal delay={0.16}><p className="hand sec-hand">{MESSAGES.capsule.sub}</p></Reveal>

        <div className="shelf">
          {OPEN_WHEN.map((env, i) => {
            const isOpened = openedEnvelopes.includes(env.id);
            return (
              <motion.button
                type="button"
                key={env.id}
                className={`shelf-env ${isOpened ? 'is-opened' : ''}`}
                initial={reduced ? false : { opacity: 0, y: 30, rotate: i % 2 ? 2 : -2 }}
                whileInView={{ opacity: 1, y: 0, rotate: i % 2 ? 1.2 : -1.2 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }}
                whileHover={reduced ? undefined : { y: -8, rotate: 0, scale: 1.02 }}
                onClick={() => setActiveEnv(env)}
                aria-label={`Otevřít dopis: otevři, až ${env.label}`}
                data-cursor={isOpened ? 'znovu ♡' : 'drž ♡'}
              >
                <span className="se-flap" aria-hidden="true" />
                <span className="se-wax" aria-hidden="true">{isOpened ? '♡' : '♥'}</span>
                <span className="se-icon" aria-hidden="true">{env.icon}</span>
                <span className="se-label hand">otevři, až {env.label}</span>
                <span className={`se-chip ${isOpened ? 'is-opened' : ''}`}>{isOpened ? MESSAGES.capsule.openedChip : MESSAGES.capsule.sealedChip}</span>
              </motion.button>
            );
          })}
        </div>
        <p className="hand shelf-note">{MESSAGES.capsule.shelfNote} ✶</p>

        <div className="noteszone">
          <Reveal><h3 className="notes-title">{MESSAGES.capsule.notesTitle}</h3></Reveal>
          <Reveal delay={0.06}><p className="hand notes-sub">{MESSAGES.capsule.notesSub}</p></Reveal>
          <form className="quickadd" onSubmit={(e) => { e.preventDefault(); packQuick(); }}>
            <input type="text" value={quick} maxLength={280} onChange={(e) => setQuick(e.target.value)}
              placeholder={MESSAGES.capsule.quickPlaceholder} aria-label={MESSAGES.capsule.quickPlaceholder} />
            <motion.button type="submit" className="btn btn--yellow" whileTap={{ scale: 0.94 }}>{MESSAGES.capsule.quickBtn}</motion.button>
          </form>
          {notes.length === 0 ? (
            <p className="hand notes-empty">{MESSAGES.capsule.notesEmpty}</p>
          ) : (
            <ul className="notes">
              <AnimatePresence initial={false}>
                {notes.map((n) => (
                  <NoteItem key={n.id} note={n} onDelete={deleteNote} onRetry={retryNote} showToast={showToast} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
      <AnimatePresence>
        {activeEnv && (
          <CapsuleModal
            key={activeEnv.id}
            env={activeEnv}
            opened={openedEnvelopes.includes(activeEnv.id)}
            onOpened={onOpened}
            onClose={() => setActiveEnv(null)}
            onPhoto={(id) => { setActiveEnv(null); onPhoto(id); }}
            instant={reduced}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
function Finale({ playPop }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const sunY = useTransform(scrollYProgress, [0, 1], [110, 0]);
  const sunOpacity = useTransform(scrollYProgress, [0, 0.7], [0.25, 1]);
  const [count, setCount] = useState(0);
  const [burst, setBurst] = useState(0);
  const [word, setWord] = useState(null);
  const wordTimer = useRef(null);
  useEffect(() => () => { if (wordTimer.current) clearTimeout(wordTimer.current); }, []);
  const onClick = () => {
    playPop();
    const next = count + 1;
    setCount(next);
    setBurst((b) => b + 1);
    setWord(MESSAGES.finale.words[Math.floor(Math.random() * MESSAGES.finale.words.length)]);
    if (wordTimer.current) clearTimeout(wordTimer.current);
    wordTimer.current = setTimeout(() => setWord(null), 1500);
  };
  return (
    <section id="konec" className="finale" ref={ref} aria-label={MESSAGES.finale.overline}>
      <div className="wrap finale-inner">
        <Reveal><Overline>{MESSAGES.finale.overline}</Overline></Reveal>
        <motion.div className="finale-sun" style={reduced ? undefined : { y: sunY, opacity: sunOpacity }}>
          <SunSVG />
        </motion.div>
        <Reveal><p className="hand finale-hand">{MESSAGES.finale.hand}</p></Reveal>
        <Reveal delay={0.1}><blockquote className="finale-quote">{MESSAGES.finale.quote}</blockquote></Reveal>
        <Reveal delay={0.18}>
          <p className="finale-sign">{MESSAGES.finale.sign}</p>
          {SITE.senderName && <p className="hand finale-name">{SITE.senderName}</p>}
        </Reveal>
        <Reveal delay={0.24} className="finale-action">
          <div className="finale-btnwrap">
            <Magnetic strength={0.2}>
              <motion.button type="button" className="btn btn--big" onClick={onClick} whileTap={{ scale: 0.93 }} data-cursor="♡">
                <HeartIcon size={17} /> {MESSAGES.finale.btn}
              </motion.button>
            </Magnetic>
            {burst > 0 && <HeartBurst seed={burst} />}
            <AnimatePresence>
              {word && (
                <motion.span key={`${word}-${count}`} className="hand finale-word" style={{ x: '-50%' }}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: -34 }} exit={{ opacity: 0, y: -50 }} transition={{ duration: 0.5 }}>
                  {word}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <p className="finale-count" aria-live="polite">{count > 0 ? `vyslano ${count} ${usmevyWord(count)} ♡` : '\u00A0'}</p>
          <AnimatePresence>
            {count >= 5 && (
              <motion.div className="finale-secret" initial={{ opacity: 0, y: 26, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, ease: EASE }}>
                <p className="hand finale-secret-kicker">{MESSAGES.finale.secretKicker}</p>
                <p>{MESSAGES.finale.secret}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
  );
}
function Footer() {
  const reduced = useReducedMotion();
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <p className="footer-brand">Veronika <HeartIcon size={12} className="nav-heart" /> España</p>
        <div className="footer-mid">
          <p>{MESSAGES.footer.made}</p>
          <p className="footer-meta">{MESSAGES.footer.meta}</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })}>
          {MESSAGES.footer.top}
        </button>
      </div>
      <p className="footer-rights">{MESSAGES.footer.rights}</p>
    </footer>
  );
}
function Toast({ toast, onHide }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div className="toast" role="status" aria-live="polite"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={{ duration: 0.3 }}>
          <span>{toast.msg}</span>
          {toast.action && (
            <button type="button" className="toast-action" onClick={() => { toast.action.fn(); onHide(); }}>
              {toast.action.label}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
   14 · APP
   ========================================================================== */
function App() {
  const reduced = !!useReducedMotion();
  const isMobile = useIsMobile();
  const fine = usePointerFine();
  const returnedFromFormSubmit = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('sent') === '1';
  const [world, setWorld] = useState(() => returnedFromFormSubmit ? 'spain' : 'gate');
  const [soundOn, setSoundOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('obalka');
  const [lb, setLb] = useState(null);
  const [heroActive, setHeroActive] = useState(true);
  const [sealOpened, setSealOpened] = useState(() => loadLS('ve-seal-v1', false));
  const [openedEnvelopes, setOpenedEnvelopes] = useState(() => loadLS('ve-opened-v1', []));
  const [notes, setNotes] = useState(() => loadLS('ve-notes-v1', []));
  const [toast, setToast] = useState(null);
  const heroRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const soundRef = useRef(null);
  const toastTimer = useRef(null);
  const notesRef = useRef(notes);
  notesRef.current = notes;

  useEffect(() => {
    document.documentElement.lang = 'cs';
    document.title = "Veronika's España ♡ — dopis, který se píše sám";
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = '#090909';
  }, []);
  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
  useEffect(() => {
    if (world !== 'spain') return undefined;
    const el = heroRef.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([en]) => setHeroActive(en.isIntersecting), { threshold: 0.04 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [world]);
  useSectionSpy(setActive, world);
  useEffect(() => () => { if (soundRef.current) soundRef.current.dispose(); }, []);
  useEffect(() => { saveLS('ve-notes-v1', notes); }, [notes]);
  useEffect(() => { saveLS('ve-opened-v1', openedEnvelopes); }, [openedEnvelopes]);
  useEffect(() => { saveLS('ve-seal-v1', sealOpened); }, [sealOpened]);

  const showToast = useCallback((msg, action) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, action });
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 2800);
  }, []);
  const hideToast = useCallback(() => { if (toastTimer.current) clearTimeout(toastTimer.current); setToast(null); }, []);

  const addNote = useCallback(({ text, kind, status }) => {
    const note = { id: uid(), text, kind, status, ts: Date.now() };
    const next = [note, ...notesRef.current];
    notesRef.current = next;
    // Persist immediately because a successful native form POST navigates away.
    saveLS('ve-notes-v1', next);
    setNotes(next);
    return note.id;
  }, []);
  const updateNote = useCallback((id, patch) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }, []);
  useEffect(() => {
    if (!returnedFromFormSubmit) return;
    const pending = notesRef.current.find((note) => note.kind === 'reply' && note.status === 'sending');
    if (pending) updateNote(pending.id, { status: 'delivered' });
    const cleanUrl = `${window.location.pathname}#napsat`;
    window.history.replaceState({}, document.title, cleanUrl);
    const timer = window.setTimeout(() => {
      document.getElementById('napsat')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [returnedFromFormSubmit, updateNote]);
  const deleteNote = useCallback((id) => {
    const cur = notesRef.current;
    const idx = cur.findIndex((n) => n.id === id);
    if (idx < 0) return;
    const removed = cur[idx];
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast(MESSAGES.ui.noteDeleted, {
      label: MESSAGES.ui.undo,
      fn: () => setNotes((prev) => {
        const c = [...prev];
        c.splice(Math.min(idx, c.length), 0, removed);
        return c;
      }),
    });
  }, [showToast]);
  const retryNote = useCallback(async (note) => {
    if (replyChannel() === 'manual') { updateNote(note.id, { status: 'saved' }); showToast(MESSAGES.ui.notePacked); return; }
    updateNote(note.id, { status: 'sending' });
    try {
      await deliverMessage(note.text);
      updateNote(note.id, { status: 'delivered' });
      showToast('Doručeno ♡');
      if (soundRef.current) soundRef.current.open();
    } catch (e) {
      updateNote(note.id, { status: 'error' });
      showToast('Stále se nedaří — zkus WhatsApp, nebo to počká na signál.');
    }
  }, [updateNote, showToast]);

  useEffect(() => {
    const onOnline = async () => {
      const queued = notesRef.current.filter((n) => n.status === 'queued');
      for (const n of queued) {
        updateNote(n.id, { status: 'sending' });
        try { await deliverMessage(n.text); updateNote(n.id, { status: 'delivered' }); }
        catch (e) { updateNote(n.id, { status: 'error' }); }
      }
      if (queued.length) showToast('Signál je zpět — vzkazy odletěly ♡');
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [updateNote, showToast]);

  const toggleSound = useCallback(() => {
    if (!soundRef.current) soundRef.current = createSoundEngine();
    const next = !soundOn;
    if (next) soundRef.current.start(); else soundRef.current.stop();
    setSoundOn(next);
  }, [soundOn]);
  const playPop = useCallback(() => { if (soundRef.current) soundRef.current.pop(); }, []);
  const playOpen = useCallback(() => { if (soundRef.current) soundRef.current.open(); }, []);

  const openList = useCallback((list, index) => {
    setLb({ list, index });
    if (soundRef.current) soundRef.current.pop();
  }, []);
  const openById = useCallback((id) => openList(PHOTOS, id - 1), [openList]);
  const openPhotoFromPressed = useCallback((p) => openList(PHOTOS, p.id - 1), [openList]);
  const closeLb = useCallback(() => setLb(null), []);
  const navLb = useCallback((i) => setLb((s) => (s ? { ...s, index: i } : s)), []);

  const breakSeal = useCallback(() => {
    setSealOpened(true);
    if (soundRef.current) soundRef.current.open();
  }, []);
  const markEnvelopeOpened = useCallback((id) => {
    setOpenedEnvelopes((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (soundRef.current) soundRef.current.open();
  }, []);

  const enterSpain = useCallback(() => { setWorld('spain'); window.scrollTo(0, 0); }, []);
  const openGarden = useCallback(() => { window.location.assign(GARDEN.url); }, []);
  const backToGate = useCallback(() => {
    setWorld('gate');
    window.scrollTo(0, 0);
    if (soundRef.current) soundRef.current.pop();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <style>{CSS}</style>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/fraunces@5/index.css" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/fraunces@5/wght-italic.css" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/manrope@5/index.css" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/caveat@5/400.css" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/caveat@5/700.css" />
      <Grain />
      {fine && !reduced && <Cursor />}
      {world === 'gate' && (
        <Gate key="gate" reduced={reduced} soundOn={soundOn} onToggleSound={toggleSound}
          onSpain={enterSpain} onGarden={openGarden} playPop={playPop} />
      )}
      {world === 'spain' && (
        <>
          <a className="skip-link" href="#vzpominky">{MESSAGES.ui.skip}</a>
          <ScrollProgress />
          <Nav active={active} soundOn={soundOn} onToggleSound={toggleSound} onOpenMenu={() => setMenuOpen(true)} />
          <AnimatePresence>{menuOpen && <MenuOverlay key="menu" active={active} onClose={() => setMenuOpen(false)} />}</AnimatePresence>
          <main id="obsah">
            <Hero reduced={reduced} isMobile={isMobile} pointerRef={pointerRef} onOpenById={openById}
              heroRef={heroRef} heroActive={heroActive} opened={sealOpened} onBreak={breakSeal} />
            <LetterSection onOpen={openPhotoFromPressed} />
            <Gallery onOpen={openList} />
            <ReplyDesk addNote={addNote} updateNote={updateNote} playPop={playPop} playOpen={playOpen} showToast={showToast} submitted={returnedFromFormSubmit} />
            <CapsuleSection notes={notes} addNote={addNote} deleteNote={deleteNote} retryNote={retryNote}
              showToast={showToast} openedEnvelopes={openedEnvelopes} onOpened={markEnvelopeOpened}
              onPhoto={openById} reduced={reduced} />
            <Finale playPop={playPop} />
          </main>
          <Footer />
          <button type="button" className="world-back" onClick={backToGate}
            aria-label={MESSAGES.gate.backLabel} title={MESSAGES.gate.backLabel} data-cursor="rozcestí">✿</button>
          <AnimatePresence>
            {lb && <Lightbox key="lb" list={lb.list} index={lb.index} onNav={navLb} onClose={closeLb} />}
          </AnimatePresence>
        </>
      )}
      <Toast toast={toast} onHide={hideToast} />
    </MotionConfig>
  );
}

/* ============================================================================
   15 · STYLES
   ========================================================================== */
const CSS = `
:root{--black:#090909;--coal:#14110c;--coal2:#1c1712;--yellow:#FFD84D;--pink:#FF4FA3;--cream:#FFF4D6;--paper:#FFF9EA;--kraft:#E9D6AC;--ink:#5a3a1e;--ok:#9CD08F;--warn:#FFC24D;--err:#FF6B6B;--info:#9DB8E8;--serif:'Fraunces Variable',Georgia,'Times New Roman',serif;--sans:'Manrope Variable',system-ui,-apple-system,'Segoe UI',sans-serif;--hand:'Caveat','Segoe Script',cursive;--nav-h:72px;--ease:cubic-bezier(.22,1,.36,1)}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;scrollbar-gutter:stable;scrollbar-color:var(--yellow) #101010;scrollbar-width:thin;background:var(--black)}
html,body{margin:0;padding:0;overflow-x:clip}
body{background:var(--black);color:var(--cream);font-family:var(--sans);font-size:16px;line-height:1.6;display:block;place-items:initial;min-width:320px;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
#root{max-width:none;margin:0;padding:0;text-align:left;width:100%}
img{display:block;max-width:100%}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
a{color:inherit;text-decoration:none}
::selection{background:var(--pink);color:#090909}
:focus-visible{outline:2px solid var(--yellow);outline-offset:3px}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-track{background:#0c0c0c}
::-webkit-scrollbar-thumb{background:linear-gradient(180deg,var(--yellow),#e3b93a);border-radius:8px;border:2px solid #0c0c0c}
::-webkit-scrollbar-thumb:hover{background:var(--pink)}
section{scroll-margin-top:calc(var(--nav-h) + 10px)}
.wrap{width:min(1240px,92vw);margin-inline:auto}
.hand{font-family:var(--hand);font-weight:500}
.magnetic{display:inline-block}
.overline{display:flex;align-items:center;gap:12px;font:700 10px var(--sans);letter-spacing:.4em;text-transform:uppercase;color:var(--yellow);margin:0 0 1.2rem}
.overline::before{content:'';width:34px;height:1px;background:var(--pink);flex:none}
.sec-title{font:560 clamp(2.1rem,5vw,3.9rem)/1.08 var(--serif);color:var(--cream);margin:0;letter-spacing:-.01em}
.sec-title em{font-style:italic;color:var(--yellow)}
.sec-title--big{font-size:clamp(2.4rem,6vw,4.6rem)}
.sec-sub{margin:1rem 0 0;font:400 15px/1.7 var(--sans);color:rgba(255,244,214,.62);max-width:58ch}
.sec-hand{margin:.9rem 0 0;font-size:22px;color:rgba(255,244,214,.65)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;font:700 12px var(--sans);letter-spacing:.2em;text-transform:uppercase;padding:16px 30px;border-radius:999px;transition:background .3s,color .3s,box-shadow .3s,border-color .3s;border:1px solid transparent}
.btn--yellow{background:var(--yellow);color:#090909}
.btn--yellow:hover{background:var(--pink);color:var(--cream);box-shadow:0 10px 40px rgba(255,79,163,.35)}
.btn--big{background:var(--yellow);color:#090909;font-size:13px;padding:19px 36px;box-shadow:0 14px 50px rgba(255,216,77,.22)}
.btn--big:hover{background:var(--pink);color:var(--cream);box-shadow:0 16px 60px rgba(255,79,163,.4)}
.btn--big[disabled]{opacity:.6;pointer-events:none}
.btn--ghost{border-color:rgba(255,244,214,.3);color:var(--cream)}
.btn--ghost:hover{border-color:var(--yellow);color:var(--yellow)}
.skip-link{position:fixed;top:-70px;left:16px;z-index:700;background:var(--yellow);color:#090909;font:700 12px var(--sans);padding:12px 18px;border-radius:0 0 8px 8px;transition:top .3s}
.skip-link:focus{top:0}
.scroll-progress{position:fixed;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,var(--yellow),var(--pink));transform-origin:0 50%;z-index:480}
.grain{position:fixed;inset:-20%;z-index:460;pointer-events:none;opacity:.5;mix-blend-mode:soft-light;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.32'/%3E%3C/svg%3E");animation:grain-shift 1.1s steps(4) infinite}
@keyframes grain-shift{0%{transform:translate(0,0)}25%{transform:translate(-2%,1%)}50%{transform:translate(1%,-2%)}75%{transform:translate(-1%,2%)}100%{transform:translate(2%,-1%)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes heartbeat{0%,100%{transform:scale(1)}30%{transform:scale(1.25)}45%{transform:scale(1.05)}60%{transform:scale(1.2)}}
@keyframes eq{0%,100%{transform:scaleY(.4)}50%{transform:scaleY(1)}}
@keyframes seal-pulse{0%{transform:scale(.8);opacity:.9}100%{transform:scale(1.35);opacity:0}}
.cursor-dot{position:fixed;top:-3px;left:-3px;width:6px;height:6px;border-radius:50%;background:var(--yellow);z-index:900;pointer-events:none}
.cursor-ring{position:fixed;top:-19px;left:-19px;width:38px;height:38px;border-radius:50%;border:1.5px solid rgba(255,244,214,.5);z-index:899;pointer-events:none;display:flex;align-items:center;justify-content:center;transition:width .25s,height .25s,top .25s,left .25s,background-color .25s,border-color .25s}
.cursor-ring.is-hover{border-color:var(--yellow)}
.cursor-ring.is-label{top:-33px;left:-33px;width:66px;height:66px;background:var(--yellow);border-color:var(--yellow)}
.cursor-ring span{font:700 9px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:#090909;opacity:0;transition:opacity .2s}
.cursor-ring.is-label span{opacity:1}
html.has-cursor *{cursor:none!important}
html.has-cursor input,html.has-cursor textarea{cursor:text!important}
.sun-svg{display:block;width:100%;height:auto}
.sun-rays{transform-box:view-box;transform-origin:50% 50%;animation:spin 46s linear infinite}
.sun-orbit{transform-box:view-box;transform-origin:50% 50%;animation:spin 15s linear infinite reverse}
.nav{position:fixed;top:0;left:0;right:0;z-index:120;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 clamp(16px,3.4vw,44px);height:var(--nav-h);transition:background .4s,border-color .4s;border-bottom:1px solid transparent}
.nav.is-scrolled{background:rgba(9,9,9,.9);backdrop-filter:blur(10px);border-bottom-color:rgba(255,216,77,.14)}
.nav-brand{font:italic 600 19px var(--serif);color:var(--cream);display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.nav-heart{color:var(--pink);animation:heartbeat 2.8s ease-in-out infinite}
.nav-links{display:flex;gap:clamp(10px,1.8vw,26px)}
.nav-links a{position:relative;font:600 10.5px var(--sans);letter-spacing:.22em;text-transform:uppercase;color:rgba(255,244,214,.6);padding:8px 2px;transition:color .3s}
.nav-links a:hover{color:var(--cream)}
.nav-links a.is-active{color:var(--yellow)}
.nav-dot{position:absolute;left:50%;bottom:-2px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--pink)}
.nav-right{display:flex;align-items:center;gap:12px}
.sound-toggle{display:inline-flex;align-items:center;gap:8px;font:600 10px var(--sans);letter-spacing:.2em;text-transform:uppercase;color:rgba(255,244,214,.7);border:1px solid rgba(255,244,214,.22);border-radius:999px;padding:9px 14px;transition:border-color .3s,color .3s,box-shadow .3s}
.sound-toggle:hover{border-color:var(--yellow);color:var(--yellow)}
.sound-toggle.is-on{border-color:var(--yellow);color:var(--yellow);box-shadow:0 0 24px rgba(255,216,77,.15)}
.sound-bars{display:none;align-items:flex-end;gap:2px;height:10px}
.sound-toggle.is-on .sound-bars{display:inline-flex}
.sound-bars i{width:2.5px;background:var(--yellow);border-radius:2px;animation:eq 1s ease-in-out infinite}
.sound-bars i:nth-child(1){height:6px}
.sound-bars i:nth-child(2){height:10px;animation-delay:.2s}
.sound-bars i:nth-child(3){height:4px;animation-delay:.4s}
.nav-burger{display:none;flex-direction:column;gap:6px;padding:10px 4px}
.nav-burger span{display:block;width:26px;height:2px;background:var(--cream);transition:background .3s}
.nav-burger:hover span{background:var(--yellow)}
.menu{position:fixed;inset:0;z-index:250;background:radial-gradient(60% 50% at 80% 10%,rgba(255,79,163,.08),transparent 60%),#0b0b0b;display:flex;flex-direction:column;padding:0 clamp(20px,6vw,44px) 40px}
.menu-top{display:flex;align-items:center;justify-content:space-between;height:var(--nav-h)}
.menu-close{font-size:18px;color:var(--cream);width:44px;height:44px;border:1px solid rgba(255,244,214,.25);border-radius:50%;transition:color .3s,border-color .3s}
.menu-close:hover{color:var(--pink);border-color:var(--pink)}
.menu-hand{margin:5vh 0 0;font-size:26px;color:var(--pink)}
.menu-links{display:flex;flex-direction:column;gap:6px;margin-top:12px}
.menu-links a{display:flex;align-items:baseline;gap:16px;font:italic 500 clamp(2rem,7vw,3.2rem)/1.25 var(--serif);color:var(--cream);padding:6px 0;border-bottom:1px solid rgba(255,244,214,.08);transition:color .3s}
.menu-links a em{font:600 11px var(--sans);letter-spacing:.2em;color:var(--yellow);font-style:normal}
.menu-links a:hover,.menu-links a.is-active{color:var(--yellow)}
.menu-foot{margin-top:auto;font-size:20px;color:rgba(255,244,214,.5)}
.hero{position:relative;min-height:100vh;min-height:100svh;display:flex;align-items:center;overflow:hidden;background:radial-gradient(70% 55% at 76% 40%,rgba(255,216,77,.1),transparent 65%),radial-gradient(45% 40% at 10% 88%,rgba(255,79,163,.07),transparent 70%),#090909;padding:calc(var(--nav-h) + 30px) 0 60px}
.hero-canvas{position:absolute;inset:0;z-index:1}
.hero-scrim{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,rgba(9,9,9,.3) 0%,transparent 24%,transparent 60%,rgba(9,9,9,.85) 92%,#090909 100%),linear-gradient(100deg,rgba(9,9,9,.55) 0%,transparent 55%)}
.hero-grid{position:relative;z-index:3;display:grid;grid-template-columns:1.15fr .85fr;gap:clamp(2rem,5vw,5rem);align-items:center}
.hero-copy{pointer-events:none}
.hero-overline{font:600 10px var(--sans);letter-spacing:.4em;text-transform:uppercase;color:var(--yellow);margin:0 0 1.4rem}
.hero-title{font:600 clamp(2.6rem,7.2vw,6.4rem)/0.96 var(--serif);letter-spacing:-.02em;margin:0;color:var(--cream)}
.ht-mask{display:block;overflow:hidden;padding:.06em .08em .12em;margin:-.06em -.08em -.12em}
.ht-line{display:block}
.ht-line--2{font-style:italic;color:var(--yellow);text-shadow:0 1px 0 #caa22a,0 2px 0 #b89225,0 3px 0 #a68420,0 4px 0 #94751b,0 5px 0 #826716,0 6px 0 #705911,0 12px 28px rgba(0,0,0,.55),0 0 70px rgba(255,216,77,.3)}
.ht-apos{color:var(--pink)}
.hero-subtitle{margin:1.4rem 0 0;font:italic 500 clamp(1.1rem,2vw,1.55rem) var(--serif);color:var(--cream)}
.hero-intro{margin:.8rem 0 0;max-width:44ch;font:400 clamp(.92rem,1.25vw,1rem)/1.75 var(--sans);color:rgba(255,244,214,.72)}
.hero-ps{margin:1.3rem 0 0;font-size:20px;color:var(--pink)}
.hero-envwrap{display:flex;justify-content:center}
.hero-fallback{position:absolute;inset:0;overflow:hidden}
.hf-sun{position:absolute;right:8%;top:18%;width:min(44vw,400px)}
.envzone{width:min(430px,100%);text-align:center}
.env{position:relative;width:100%;aspect-ratio:16/10;perspective:1100px}
.env-back{position:absolute;inset:0;background:#f0e2ba;border-radius:6px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.env-letter{position:absolute;left:6%;right:6%;top:7%;bottom:9%;background:var(--paper);border-radius:3px;box-shadow:0 8px 30px rgba(0,0,0,.22);z-index:2;padding:16% 12% 0;display:flex;flex-direction:column;gap:9px}
.env-letter-line{display:block;height:5px;background:rgba(25,25,25,.14);border-radius:3px}
.env-letter-line.short{width:55%}
.env-flap{position:absolute;left:0;right:0;top:0;height:52%;background:linear-gradient(180deg,#f6eccd,#e8d8ab);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top center;z-index:3;backface-visibility:hidden;border-radius:6px 6px 0 0}
.env-front{position:absolute;inset:0;background:linear-gradient(180deg,#f3e6c0,#eee0b6);clip-path:polygon(0 0,50% 46%,100% 0,100% 100%,0 100%);z-index:4;border-radius:6px}
.env-address{position:absolute;left:22px;bottom:20px;font-size:24px;color:#2a2a2a;transform:rotate(-2deg)}
.env-stamp{position:absolute;right:16px;bottom:16px;width:58px;height:66px;background:var(--yellow);border:2px dashed rgba(9,9,9,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transform:rotate(3deg)}
.env-stamp-sun{width:34px}
.env-stamp em{font:700 6.5px var(--sans);letter-spacing:.08em;color:#191919;font-style:normal}
.env-sealwrap{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);z-index:6}
.env-seal{width:66px;height:66px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#ff7cbb,#FF4FA3 55%,#d12c7c);color:var(--cream);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 22px rgba(255,79,163,.4),inset 0 2px 6px rgba(255,255,255,.35),inset 0 -4px 8px rgba(0,0,0,.28);position:relative}
.env-seal::after{content:'';position:absolute;inset:-8px;border-radius:50%;border:1px solid rgba(255,79,163,.5);animation:seal-pulse 2.2s ease-out infinite}
.env-hint{margin:26px 0 0;font-size:21px;color:rgba(255,244,214,.65)}
.env-after{margin-top:26px;display:flex;flex-direction:column;align-items:center;gap:14px}
.env-opened-note{margin:0;font-size:21px;color:var(--pink)}
.hburst{position:absolute;left:50%;top:45%;z-index:8;pointer-events:none}
.hburst span{position:absolute;font-size:17px;line-height:1}
.lettersec{position:relative;background:radial-gradient(55% 40% at 50% 20%,rgba(255,216,77,.06),transparent 70%),#0c0a08;padding:clamp(90px,14vh,150px) 0}
.lp{width:min(760px,100%);margin:3rem auto 0;display:flex;flex-direction:column;gap:0}
.lp-page{position:relative;background:var(--paper);color:#222;padding:clamp(2.2rem,5vw,3.6rem) clamp(1.6rem,5vw,3.2rem);box-shadow:0 30px 90px rgba(0,0,0,.55)}
.lp-page::before{content:'';position:absolute;left:26px;top:26px;bottom:26px;width:1px;background:rgba(255,79,163,.35)}
.lp-page::after{content:'';position:absolute;right:0;bottom:0;border-style:solid;border-width:0 0 28px 28px;border-color:transparent transparent rgba(9,9,9,.14) transparent}
.lp-tape{top:-12px}
.lp-label{margin:0 0 1.4rem;font-size:17px;color:rgba(90,58,30,.6);letter-spacing:.04em}
.lp-salute{font-size:clamp(26px,3.4vw,34px);color:#c22a76;margin:0 0 .7em}
.lp-handline{font-size:24px;color:#8a2456;margin:0 0 .8em}
.lp-text{font:400 clamp(1.02rem,1.5vw,1.18rem)/1.9 var(--serif);margin:0 0 1.3em;color:#242018}
.lp-lead::first-letter{font:600 3.1em/.75 var(--serif);float:left;padding:6px 10px 0 0;color:#c22a76}
.ink-w{display:inline-block;will-change:transform,opacity}
.lp-ps{margin:1.6rem 0 0;font-size:22px;color:rgba(25,25,25,.75)}
.lp-ps-tilt{display:inline-block;transform:rotate(-.6deg)}
.lp-sign{text-align:right;margin-top:2.2rem}
.lp-sign p{margin:0}
.lp-sign p:first-child{font:italic 500 18px var(--serif)}
.lp-name{font-size:34px;color:#c22a76}
.lp-divider{text-align:center;color:var(--pink);font-size:22px;padding:26px 0;opacity:.85}
.press{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(10px,2vw,22px);margin:1.8rem 0 2rem;padding:6px 0}
.press-pol{position:relative;width:clamp(140px,22vw,185px);background:var(--cream);padding:9px 9px 10px;box-shadow:0 16px 40px rgba(0,0,0,.35);text-align:center;transition:box-shadow .35s}
.press-pol:hover{box-shadow:0 24px 60px -12px rgba(255,79,163,.3),0 14px 40px rgba(0,0,0,.45)}
.press-media{position:relative;display:block;aspect-ratio:4/5;overflow:hidden;background:#161616}
.press-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s}
.press-media img.is-loaded{opacity:1}
.press-note{display:block;padding:9px 4px 2px;font-size:17px;color:#2a2a2a;line-height:1.2}
.tape{position:absolute;top:-11px;left:50%;width:82px;height:24px;transform:translateX(-50%) rotate(-4deg);background:rgba(255,216,77,.85);box-shadow:0 3px 8px rgba(0,0,0,.25);z-index:3}
.tape--pink{background:rgba(255,79,163,.78)}
.gallery{position:relative;background:#090909;padding:clamp(90px,14vh,150px) 0 clamp(70px,10vh,110px);overflow:hidden}
.gallery-head{position:relative;margin-bottom:2.4rem}
.gallery-head > div{position:relative;z-index:1}
.gallery-ghost{position:absolute;right:-1%;top:-58%;font:800 clamp(160px,26vw,380px)/1 var(--serif);color:transparent;-webkit-text-stroke:1.5px rgba(255,216,77,.13);pointer-events:none;user-select:none;z-index:0}
.g-controls{position:sticky;top:calc(var(--nav-h) - 1px);z-index:40;display:flex;gap:16px;align-items:center;flex-wrap:wrap;background:rgba(9,9,9,.92);backdrop-filter:blur(8px);padding:14px 0;border-bottom:1px solid rgba(255,244,214,.08)}
.g-search{position:relative;flex:1 1 320px;max-width:600px;display:flex;align-items:center;gap:12px;border-bottom:2px solid rgba(255,244,214,.22);padding:6px 2px;transition:border-color .3s}
.g-search:focus-within{border-color:var(--yellow)}
.g-search-icon{color:var(--pink);flex:none}
.g-search input{flex:1;background:none;border:0;outline:none;color:var(--cream);font:italic 500 clamp(1rem,1.6vw,1.2rem) var(--serif);padding:6px 0;min-width:0}
.g-search input::placeholder{color:rgba(255,244,214,.38)}
.g-search input::-webkit-search-cancel-button{display:none}
.g-clear{color:rgba(255,244,214,.5);font-size:14px;padding:6px;transition:color .3s}
.g-clear:hover{color:var(--pink)}
.g-reset{font:600 11px var(--sans);letter-spacing:.1em;color:var(--pink);padding:9px 6px;border-bottom:1px dashed rgba(255,79,163,.5);transition:color .3s}
.g-reset:hover{color:var(--cream)}
.g-count{margin:16px 0 4px;font:500 11px var(--sans);letter-spacing:.22em;text-transform:uppercase;color:rgba(255,244,214,.45)}
.g-count strong{color:var(--yellow);font-weight:700}
.g-count-total{color:rgba(255,244,214,.3)}
.g-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:clamp(12px,1.8vw,24px);grid-auto-flow:dense;margin-top:clamp(1.6rem,3vw,2.6rem)}
.g-card{position:relative;display:block;text-align:left;margin-top:calc(var(--o,0)*1rem);z-index:1;transition:box-shadow .45s ease;box-shadow:0 10px 34px rgba(0,0,0,.45)}
.g-card:hover,.g-card:focus-visible{z-index:6;box-shadow:0 26px 70px -18px rgba(255,216,77,.28),0 14px 44px rgba(0,0,0,.6)}
.g-card[data-s="4"]{grid-column:span 4}
.g-card[data-s="5"]{grid-column:span 5}
.g-card[data-s="6"]{grid-column:span 6}
.g-card[data-s="7"]{grid-column:span 7}
.g-card[data-s="8"]{grid-column:span 8}
.g-card[data-s="12"]{grid-column:span 12}
.g-media{position:relative;display:block;overflow:hidden;background:#161616}
.g-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s ease,transform .8s var(--ease)}
.g-media img.is-loaded{opacity:1}
.g-card:hover .g-media img{transform:scale(1.045)}
.g-num{position:absolute;top:10px;left:10px;font:600 10px/1 var(--sans);letter-spacing:.14em;color:var(--cream);background:rgba(9,9,9,.62);border:1px solid rgba(255,244,214,.22);padding:4px 7px;z-index:2}
.g-overlay{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;gap:3px;padding:14px;background:linear-gradient(180deg,rgba(9,9,9,0),rgba(9,9,9,.9));opacity:0;transform:translateY(10px);transition:opacity .35s ease,transform .35s ease;z-index:2}
.g-card:hover .g-overlay,.g-card:focus-visible .g-overlay{opacity:1;transform:none}
.g-overlay-num{font:700 10px var(--sans);letter-spacing:.2em;color:var(--yellow)}
.g-overlay-title{font:italic 500 16px var(--serif);color:var(--cream)}
.g-overlay-loc{font:500 11px var(--sans);color:rgba(255,244,214,.65)}
.g-overlay-cta{font:600 10px var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--pink);margin-top:4px}
.g-card--pol{background:var(--cream);padding:10px 10px 12px;box-shadow:0 14px 40px rgba(0,0,0,.5)}
.g-caption{display:block;padding:10px 4px 2px;font-size:19px;color:#232323;line-height:1.15}
.g-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:70px 0 50px}
.g-empty-sun{width:130px;opacity:.9}
.g-empty-title{font:italic 500 clamp(1.3rem,2.6vw,1.8rem) var(--serif);color:var(--cream);margin:0}
.g-empty-sub{font:400 14px var(--sans);color:rgba(255,244,214,.55);margin:0 0 14px}
.g-hint{margin:3rem 0 0;text-align:center;font-size:20px;color:rgba(255,244,214,.5)}
.interlude{max-width:820px;margin:clamp(3.4rem,7vw,5.4rem) auto;text-align:center;padding:0 10px}
.interlude-star{display:block;color:var(--pink);font-size:20px;margin-bottom:1.1rem}
.interlude blockquote{margin:0;font:italic 500 clamp(1.35rem,2.9vw,2.05rem)/1.5 var(--serif);color:var(--cream);text-wrap:balance}
.interlude-kicker{margin:1.1rem 0 0;font-size:21px;color:var(--yellow)}
.ph-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:linear-gradient(180deg,#181818,#121212);text-align:center;padding:14px}
.ph-fallback-sun{width:clamp(50px,30%,92px)}
.ph-fallback-num{font:600 15px var(--serif);color:var(--yellow);letter-spacing:.12em;margin:0}
.ph-fallback-note{font-size:15px;color:rgba(255,244,214,.6);margin:0}
.ph-fallback--big{position:static;width:min(420px,76vw);aspect-ratio:4/5;border:1px dashed rgba(255,244,214,.25)}
.ph-fallback-path{font:400 11px monospace;color:rgba(255,244,214,.35);word-break:break-all;margin:0}
.lb{position:fixed;inset:0;z-index:400;background:rgba(6,6,6,.96);display:flex;align-items:center;justify-content:center;padding:76px 90px 64px}
.lb-top{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:20px 26px;z-index:5}
.lb-counter{font:600 13px var(--sans);letter-spacing:.3em;color:var(--yellow)}
.lb-counter em{color:rgba(255,244,214,.4);font-style:normal;margin:0 2px}
.lb-close{display:inline-flex;gap:10px;align-items:center;font:600 11px var(--sans);letter-spacing:.22em;text-transform:uppercase;color:var(--cream);border:1px solid rgba(255,244,214,.25);padding:10px 16px;border-radius:999px;transition:border-color .3s,color .3s}
.lb-close:hover{border-color:var(--pink);color:var(--pink)}
.lb-nav{position:absolute;top:50%;transform:translateY(-50%);width:54px;height:54px;border-radius:50%;border:1px solid rgba(255,244,214,.25);color:var(--cream);display:flex;align-items:center;justify-content:center;transition:border-color .3s,color .3s,box-shadow .3s;z-index:5;background:rgba(9,9,9,.4)}
.lb-nav:hover{border-color:var(--yellow);color:var(--yellow);box-shadow:0 0 30px rgba(255,216,77,.25)}
.lb-nav--prev{left:22px}
.lb-nav--next{right:22px}
.lb-figure{margin:0;max-width:min(1080px,100%);display:flex;flex-direction:column;gap:16px;align-items:center;cursor:grab}
.lb-figure:active{cursor:grabbing}
.lb-imgwrap{background:#111;padding:10px;border:1px solid rgba(255,244,214,.16);box-shadow:0 40px 120px rgba(0,0,0,.7),0 0 80px rgba(255,216,77,.07)}
.lb-img{display:block;max-width:calc(100vw - 220px);max-height:68vh;width:auto;height:auto}
.lb-caption{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;justify-content:center;text-align:center;max-width:640px}
.lb-num{font:700 11px var(--sans);letter-spacing:.24em;color:var(--yellow)}
.lb-title{font:italic 500 19px var(--serif);color:var(--cream)}
.lb-loc{font:500 12px var(--sans);color:rgba(255,244,214,.6)}
.lb-cap{width:100%;font:400 13.5px/1.6 var(--sans);color:rgba(255,244,214,.65)}
.lb-hint{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);font:500 10px var(--sans);letter-spacing:.24em;text-transform:uppercase;color:rgba(255,244,214,.35);margin:0}
.reply{position:relative;background:radial-gradient(55% 45% at 50% 30%,rgba(255,79,163,.06),transparent 70%),#0c0a09;padding:clamp(90px,14vh,150px) 0}
.postcard{position:relative;margin-top:2.4rem;background:var(--paper);color:#222;display:grid;grid-template-columns:1.5fr .9fr;box-shadow:0 30px 90px rgba(0,0,0,.55);max-width:900px}
.pc-tape{top:-12px}
.pc-left{padding:clamp(1.6rem,3.5vw,2.6rem);border-right:1px dashed rgba(90,58,30,.35);display:flex;flex-direction:column}
.pc-label{font-size:26px;color:#8a2456;margin-bottom:6px}
.pc-text{flex:1;min-height:190px;background:repeating-linear-gradient(180deg,transparent 0 33px,rgba(90,58,30,.18) 33px 34px);border:0;outline:none;resize:vertical;font:500 21px/34px var(--hand);color:#2a2018;padding:0 2px;width:100%}
.pc-text::placeholder{color:rgba(90,58,30,.45)}
.pc-text:focus{outline:none}
.pc-meta{display:flex;justify-content:space-between;gap:10px;margin-top:12px;font:600 10px var(--sans);letter-spacing:.16em;text-transform:uppercase;color:rgba(90,58,30,.55)}
.pc-privacy{color:#c22a76}
.pc-right{position:relative;padding:clamp(1.4rem,3vw,2.2rem);display:flex;flex-direction:column;gap:10px;justify-content:flex-end}
.pc-stamp{position:absolute;top:16px;right:16px;width:62px;height:72px;background:var(--yellow);border:2px dashed rgba(9,9,9,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transform:rotate(3deg)}
.pc-stamp-sun{width:36px}
.pc-stamp em{font:700 6.5px var(--sans);letter-spacing:.08em;color:#191919;font-style:normal}
.pc-addr{font-size:22px;color:#2a2a2a}
.pc-lines{display:block;margin-top:8px}
.pc-lines i{display:block;height:4px;background:rgba(90,58,30,.2);border-radius:2px;margin:9px 0}
.pc-lines i:nth-child(2){width:82%}
.pc-lines i:nth-child(3){width:60%}
.reply-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:1.6rem;align-items:center}
.reply-status{margin-top:1.2rem;min-height:44px}
.reply-hint{margin:0;font-size:19px;color:rgba(255,244,214,.5)}
.rs{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;font:400 14px/1.6 var(--sans);padding:14px 18px;border:1px solid;max-width:720px}
.rs b{font-weight:800}
.rs--ok{border-color:rgba(156,208,143,.5);background:rgba(156,208,143,.08);color:#d9efce}
.rs--ok b{color:var(--ok)}
.rs--info{border-color:rgba(157,184,232,.5);background:rgba(157,184,232,.08);color:#dbe6f7}
.rs--info b{color:var(--info)}
.rs--warn{border-color:rgba(255,194,77,.5);background:rgba(255,194,77,.08);color:#f7e8c8}
.rs--warn b{color:var(--warn)}
.rs--err{border-color:rgba(255,107,107,.5);background:rgba(255,107,107,.08);color:#f7d4d4}
.rs--err b{color:var(--err)}
.rs-link{font:700 12px var(--sans);letter-spacing:.06em;color:var(--yellow);border-bottom:1px dashed rgba(255,216,77,.5);padding-bottom:1px;transition:color .3s}
.rs-link:hover{color:var(--pink);border-color:var(--pink)}
.capsule{position:relative;background-color:#100d08;background-image:radial-gradient(rgba(255,244,214,.045) 1px,transparent 1.6px);background-size:26px 26px;padding:clamp(90px,14vh,150px) 0}
.shelf{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:clamp(14px,2vw,22px);margin-top:2.6rem}
.shelf-env{position:relative;background:linear-gradient(180deg,#f6eccd,var(--kraft));color:#2a2018;padding:56px 18px 18px;min-height:190px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;border-radius:5px;box-shadow:0 20px 50px rgba(0,0,0,.5);transition:box-shadow .35s}
.shelf-env:hover{box-shadow:0 28px 70px -14px rgba(255,79,163,.35),0 18px 50px rgba(0,0,0,.55)}
.se-flap{position:absolute;left:0;right:0;top:0;height:46px;background:linear-gradient(180deg,#efe0b8,#e4d0a2);clip-path:polygon(0 0,100% 0,50% 100%);border-radius:5px 5px 0 0}
.se-wax{position:absolute;left:50%;top:40px;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#ff7cbb,#FF4FA3 55%,#c22a76);color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:inset 0 1px 3px rgba(255,255,255,.4),0 4px 10px rgba(0,0,0,.35);z-index:2}
.shelf-env.is-opened .se-wax{background:radial-gradient(circle at 34% 30%,#ffe9a8,var(--yellow) 55%,#c99b2a);color:#5a3a1e}
.se-icon{font-size:22px;color:#8a2456;margin-top:6px}
.se-label{font-size:21px;line-height:1.2;color:#3a2c18}
.se-chip{margin-top:auto;font:800 9px var(--sans);letter-spacing:.2em;text-transform:uppercase;color:rgba(90,58,30,.6);border:1px solid rgba(90,58,30,.35);border-radius:999px;padding:4px 10px}
.se-chip.is-opened{color:#c22a76;border-color:rgba(194,42,118,.5)}
.shelf-note{margin:1.4rem 0 0;text-align:center;font-size:19px;color:rgba(255,244,214,.5)}
.noteszone{margin-top:clamp(3rem,6vw,4.6rem);border-top:1px solid rgba(255,216,77,.15);padding-top:2.4rem}
.notes-title{font:560 clamp(1.5rem,2.8vw,2.1rem) var(--serif);color:var(--cream);margin:0}
.notes-sub{margin:.5rem 0 0;font-size:20px;color:rgba(255,244,214,.6)}
.quickadd{display:flex;gap:10px;margin-top:1.4rem;flex-wrap:wrap}
.quickadd input{flex:1 1 260px;background:#14110c;border:1px solid rgba(255,244,214,.22);border-radius:999px;color:var(--cream);font:500 19px var(--hand);padding:12px 20px;outline:none;transition:border-color .3s;min-width:0}
.quickadd input:focus{border-color:var(--yellow)}
.quickadd input::placeholder{color:rgba(255,244,214,.35)}
.notes{list-style:none;margin:1.6rem 0 0;padding:0;display:flex;flex-direction:column;gap:10px}
.notes-empty{margin:1.6rem 0 0;font-size:21px;color:rgba(255,244,214,.5)}
.note{background:#16120c;border:1px solid rgba(255,244,214,.12);overflow:hidden}
.note-head{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:13px 16px;transition:background .3s}
.note-head:hover{background:rgba(255,216,77,.05)}
.note-kind{flex:none;font:800 9px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--yellow);border:1px solid rgba(255,216,77,.4);border-radius:999px;padding:4px 9px}
.note-kind.is-reply{color:var(--pink);border-color:rgba(255,79,163,.45)}
.note-preview{flex:1;min-width:0;font-size:19px;color:rgba(255,244,214,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.note-date{flex:none;font:600 10px var(--sans);letter-spacing:.1em;color:rgba(255,244,214,.4)}
.chip-status{flex:none;font:800 9px var(--sans);letter-spacing:.1em;text-transform:uppercase;border-radius:999px;padding:4px 9px;border:1px solid}
.tone-ok{color:var(--ok);border-color:rgba(156,208,143,.5);background:rgba(156,208,143,.08)}
.tone-warn{color:var(--warn);border-color:rgba(255,194,77,.5);background:rgba(255,194,77,.08)}
.tone-err{color:var(--err);border-color:rgba(255,107,107,.5);background:rgba(255,107,107,.08)}
.tone-info{color:var(--info);border-color:rgba(157,184,232,.5);background:rgba(157,184,232,.08)}
.note-caret{flex:none;color:rgba(255,244,214,.5);transition:transform .3s}
.note-caret.is-open{transform:rotate(180deg)}
.note-body{overflow:hidden}
.note-text{margin:0;padding:4px 18px 10px;font-size:21px;line-height:1.45;color:var(--cream);white-space:pre-wrap;word-break:break-word}
.note-actions{display:flex;flex-wrap:wrap;gap:8px;padding:0 16px 14px}
.nbtn{font:700 10px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:rgba(255,244,214,.7);border:1px solid rgba(255,244,214,.25);border-radius:999px;padding:8px 13px;transition:.3s}
.nbtn:hover{border-color:var(--yellow);color:var(--yellow)}
.nbtn--pink{color:var(--pink);border-color:rgba(255,79,163,.5)}
.nbtn--pink:hover{background:var(--pink);color:#fff;border-color:var(--pink)}
.nbtn--danger{color:rgba(255,107,107,.85);border-color:rgba(255,107,107,.4)}
.nbtn--danger:hover{background:var(--err);color:#1a0d0d;border-color:var(--err)}
.cm-layer{position:fixed;inset:0;z-index:300;background:rgba(8,7,5,.9);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:clamp(10px,3vh,30px) clamp(10px,3vw,30px)}
.envmodal{position:relative;width:min(620px,100%);max-height:min(90vh,840px);overflow-y:auto;background:var(--coal);border:1px solid rgba(255,216,77,.25);padding:clamp(24px,4vw,40px);text-align:center;box-shadow:0 40px 120px rgba(0,0,0,.7);scrollbar-width:thin;scrollbar-color:var(--yellow) #14110c}
.xbtn{position:absolute;top:14px;right:14px;z-index:10;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,244,214,.3);color:var(--cream);font-size:15px;transition:.3s;background:rgba(15,13,10,.6)}
.xbtn:hover{border-color:var(--pink);color:var(--pink);transform:rotate(90deg)}
.em-kicker{margin:0;font-size:22px;color:var(--pink)}
.em-title{font:italic 560 clamp(1.4rem,3vw,2rem)/1.25 var(--serif);color:var(--cream);margin:.4rem 0 1.6rem}
.em-sealed{display:flex;flex-direction:column;align-items:center;gap:20px}
.em-env{position:relative;width:min(280px,80%);aspect-ratio:16/10;background:linear-gradient(180deg,#f6eccd,var(--kraft));border-radius:5px;box-shadow:0 20px 50px rgba(0,0,0,.5)}
.em-flap{position:absolute;left:0;right:0;top:0;height:52%;background:linear-gradient(180deg,#efe0b8,#e4d0a2);clip-path:polygon(0 0,100% 0,50% 100%);border-radius:5px 5px 0 0}
.em-wax{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#ff7cbb,#FF4FA3 55%,#c22a76);color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:inset 0 2px 4px rgba(255,255,255,.4),0 6px 14px rgba(0,0,0,.35)}
.holdbtn{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px;touch-action:none;-webkit-user-select:none;user-select:none}
.holdbtn svg{width:74px;height:74px;transform:rotate(-90deg)}
.hold-track{fill:none;stroke:rgba(255,244,214,.18);stroke-width:3}
.hold-fill{fill:none;stroke:var(--pink);stroke-width:3.5;stroke-linecap:round;transition:stroke .3s}
.holdbtn.is-done .hold-fill{stroke:var(--yellow)}
.hold-core{position:absolute;top:6px;left:50%;transform:translateX(-50%);width:74px;height:74px;display:flex;align-items:center;justify-content:center;font-size:24px;color:var(--pink)}
.holdbtn.is-done .hold-core{color:var(--yellow)}
.hold-text{font-size:19px;color:rgba(255,244,214,.7);max-width:240px;line-height:1.2}
.em-hint{margin:0;font-size:18px;color:rgba(255,244,214,.45)}
.em-letter{position:relative;background:var(--paper);color:#242018;text-align:left;padding:clamp(1.8rem,4vw,2.6rem);margin-top:6px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.em-letter::before{content:'';position:absolute;left:20px;top:20px;bottom:20px;width:1px;background:rgba(255,79,163,.35)}
.em-letter-wax{position:absolute;top:-20px;left:50%;margin-left:-22px}
.em-text{font:400 16.5px/1.85 var(--serif);margin:0 0 1.4rem}
.em-photos{display:flex;gap:10px;flex-wrap:wrap}
.em-thumb{position:relative;width:96px;background:var(--cream);padding:5px 5px 6px;box-shadow:0 8px 20px rgba(0,0,0,.3);transition:transform .3s,box-shadow .3s;text-align:center}
.em-thumb:hover{transform:translateY(-4px) rotate(-1deg);box-shadow:0 14px 30px rgba(255,79,163,.25)}
.em-thumb-media{position:relative;display:block;aspect-ratio:1/1;overflow:hidden;background:#161616}
.em-thumb-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .5s}
.em-thumb-media img.is-loaded{opacity:1}
.em-thumb span:last-child{display:block;font:700 9px var(--sans);letter-spacing:.16em;color:#5a3a1e;padding-top:5px}
.em-sign{margin:1.4rem 0 0;text-align:right;font-size:22px;color:#c22a76}
.finale{position:relative;overflow:hidden;background:radial-gradient(55% 42% at 50% 78%,rgba(255,216,77,.13),transparent 72%),#090909;padding:clamp(90px,14vh,160px) 0 clamp(80px,10vh,120px);text-align:center}
.finale .overline{justify-content:center}
.finale-inner{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center}
.finale-sun{position:relative;width:clamp(220px,30vw,340px);margin:1.4rem 0 .6rem}
.finale-hand{font-size:22px;color:var(--pink);margin:0}
.finale-quote{font:italic 500 clamp(1.5rem,3.4vw,2.5rem)/1.45 var(--serif);color:var(--cream);max-width:820px;margin:1.4rem auto 0;text-wrap:balance}
.finale-sign{margin:2.2rem 0 0;font:500 15px var(--sans);letter-spacing:.06em;color:rgba(255,244,214,.85)}
.finale-name{font-size:36px;color:var(--yellow);margin:6px 0 0}
.finale-action{margin-top:2.4rem;display:flex;flex-direction:column;align-items:center}
.finale-btnwrap{position:relative;display:inline-block}
.finale-word{position:absolute;left:50%;top:-14px;color:var(--pink);font-size:22px;white-space:nowrap;pointer-events:none}
.finale-count{margin:12px 0 0;font:600 11px var(--sans);letter-spacing:.22em;text-transform:uppercase;color:var(--yellow);min-height:16px}
.finale-secret{margin-top:2.2rem;max-width:520px;border:1px solid rgba(255,79,163,.45);padding:26px 30px;background:rgba(255,79,163,.06);box-shadow:0 0 60px rgba(255,79,163,.12)}
.finale-secret-kicker{color:var(--pink);font-size:22px;margin:0 0 8px}
.finale-secret p:last-child{font:italic 500 17px/1.7 var(--serif);color:var(--cream);margin:0}
.footer{border-top:1px solid rgba(255,216,77,.16);padding:44px 0 30px;background:#070707}
.footer-grid{display:flex;align-items:center;justify-content:space-between;gap:22px;flex-wrap:wrap}
.footer-brand{font:italic 500 20px var(--serif);color:var(--cream);display:flex;align-items:center;gap:7px;margin:0}
.footer-mid{font:400 12.5px/1.7 var(--sans);color:rgba(255,244,214,.55);text-align:center}
.footer-mid p{margin:0}
.footer-meta{color:rgba(255,216,77,.6);letter-spacing:.08em}
.footer-rights{margin:26px 0 0;text-align:center;font:400 11px var(--sans);letter-spacing:.14em;color:rgba(255,244,214,.3)}
.toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:650;display:flex;align-items:center;gap:14px;background:var(--cream);color:#1a1409;font:700 13px var(--sans);padding:12px 20px;border-radius:999px;box-shadow:0 14px 40px rgba(0,0,0,.5);max-width:92vw}
.toast span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.toast-action{flex:none;font:800 12px var(--sans);letter-spacing:.08em;text-transform:uppercase;color:#c22a76;border-bottom:2px solid #c22a76;padding-bottom:1px}
.wax-mini{display:inline-flex;width:44px;height:44px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#ff7cbb,#FF4FA3 55%,#d12c7c);color:var(--cream);align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(255,79,163,.35),inset 0 2px 5px rgba(255,255,255,.3),inset 0 -3px 6px rgba(0,0,0,.25);flex:none}
.gate{position:fixed;inset:0;z-index:500;background:linear-gradient(180deg,#FFF8FB 0%,#FFE9F2 55%,#FFDCEA 100%);color:#5A2A40;overflow-y:auto;overflow-x:hidden;transition:transform .65s var(--ease),opacity .65s var(--ease);scrollbar-color:#FF8FB8 #FFE9F2;scrollbar-width:thin}
.gate--leave{transform:translateY(-102%);opacity:.95}
.gate::-webkit-scrollbar-track{background:#FFE9F2}
.gate::-webkit-scrollbar-thumb{background:#FF8FB8;border-color:#FFE9F2}
.gate::-webkit-scrollbar-thumb:hover{background:#FF4FA3}
.gate :focus-visible{outline:3px solid #FF4FA3;outline-offset:4px}
.gate ::selection{background:#FF4FA3;color:#fff}
.petals{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
.gate-clouds{position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(38% 26% at 18% 16%,rgba(255,255,255,.9),transparent 70%),radial-gradient(30% 22% at 84% 28%,rgba(255,255,255,.75),transparent 70%),radial-gradient(26% 20% at 60% 78%,rgba(255,214,231,.6),transparent 70%);animation:clouds 14s ease-in-out infinite alternate}
@keyframes clouds{to{transform:translateX(2%) translateY(-1%)}}
.gate-top{position:absolute;top:0;left:0;right:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:16px clamp(16px,4vw,34px)}
.gate-brand{font-size:24px;color:#C2497E}
.gate .sound-toggle{color:#7A3B57;border-color:rgba(122,59,87,.35);background:rgba(255,255,255,.55)}
.gate .sound-toggle:hover,.gate .sound-toggle.is-on{border-color:#FF4FA3;color:#C2497E;box-shadow:0 0 24px rgba(255,79,163,.18)}
.gate .sound-bars i{background:#FF4FA3}
.gate-inner{position:relative;z-index:3;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:96px 0 48px}
.gate-kicker{font:800 10px var(--sans);letter-spacing:.5em;text-transform:uppercase;color:#E76FA0;margin:0 0 10px}
.gate-title{font-size:clamp(56px,10vw,104px);line-height:.95;color:#5A2A40;margin:0;text-shadow:0 3px 0 #fff;font-weight:700}
.gate-sub{font:italic 500 clamp(1.05rem,2vw,1.35rem)/1.6 var(--serif);color:#8A4A66;margin:14px auto 0;max-width:44ch}
.doors{display:grid;grid-template-columns:1.08fr .92fr;gap:clamp(18px,3vw,34px);margin-top:clamp(34px,5vh,56px);width:min(880px,100%);align-items:stretch}
.door{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;padding:26px 22px 20px;text-align:center;border-radius:16px;transition:box-shadow .35s;overflow:visible}
.door--garden{background:#FFFDF7;border:2px solid #F7B8CF;box-shadow:0 20px 50px rgba(231,111,160,.22);color:#5A2A40}
.door--garden::before{content:'';position:absolute;inset:8px;border:1.5px dashed rgba(231,111,160,.45);border-radius:10px;pointer-events:none}
.door--garden:hover{box-shadow:0 30px 70px -12px rgba(255,79,163,.4)}
.door--spain{background:#171310;border:2px solid rgba(255,216,77,.4);box-shadow:0 20px 50px rgba(90,42,64,.3);color:var(--cream)}
.door--spain::before{content:'';position:absolute;inset:8px;border:1.5px dashed rgba(255,216,77,.3);border-radius:10px;pointer-events:none}
.door--spain:hover{box-shadow:0 30px 70px -12px rgba(255,216,77,.35)}
.door-tape{top:-12px}
.door-num{position:absolute;top:12px;left:14px;font:800 10px var(--sans);letter-spacing:.24em;color:#E76FA0}
.door--spain .door-num{color:var(--yellow)}
.door-title{font:600 clamp(1.5rem,2.6vw,2rem)/1.15 var(--serif);margin-top:6px}
.door-title em{display:block;font-size:.72em;color:#C2497E;margin-top:2px}
.door-title--spain{font-style:italic;color:var(--yellow);text-transform:lowercase}
.door-note{font-size:19px;color:#8A4A66}
.door--spain .door-note{color:rgba(255,244,214,.65)}
.door-key{margin-top:auto;font:700 9px var(--sans);letter-spacing:.22em;text-transform:uppercase;color:rgba(122,59,87,.5);border:1px solid rgba(122,59,87,.25);border-radius:999px;padding:4px 10px}
.door--spain .door-key{color:rgba(255,244,214,.45);border-color:rgba(255,244,214,.2)}
.gscene{width:100%;max-width:300px;height:auto}
.gflower{transform-box:fill-box;transform-origin:50% 100%;animation:gsway 3.2s ease-in-out infinite alternate}
@keyframes gsway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
.kitty{position:absolute;top:-62px;right:10px;width:100px;z-index:4;transform:rotate(7deg);animation:kittybob 3.4s ease-in-out infinite;pointer-events:none}
.door--garden:hover .kitty{animation-duration:1.2s}
@keyframes kittybob{0%,100%{translate:0 0}50%{translate:0 -6px}}
.kitty svg{width:100%;height:auto;filter:drop-shadow(0 8px 14px rgba(231,111,160,.3))}
.kitty-bubble{position:absolute;left:-64px;top:6px;background:#fff;border:1.5px solid #F7B8CF;border-radius:12px 12px 2px 12px;padding:2px 10px;font-size:16px;color:#C2497E;white-space:nowrap}
.door-scene-spain{position:relative;width:100%;max-width:300px;height:150px;display:flex;align-items:center;justify-content:center}
.ds-sun{width:118px}
.ds-ghost{position:absolute;right:6px;top:-4px;font:800 74px/1 var(--serif);color:transparent;-webkit-text-stroke:1.5px rgba(255,216,77,.4)}
.ds-env{position:absolute;left:14px;bottom:4px;font-size:30px;color:var(--pink);transform:rotate(-10deg)}
.gate-hint{margin:26px 0 0;font-size:19px;color:#B06A8C}
.gate-poof{position:absolute;left:50%;top:58%;z-index:6;pointer-events:none}
.gate-poof span{position:absolute;font-size:20px;line-height:1}
.world-back{position:fixed;left:18px;bottom:18px;z-index:130;width:52px;height:52px;border-radius:50%;background:#FFF6F9;border:2px solid #F7B8CF;color:#C2497E;font-size:22px;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 26px rgba(0,0,0,.35);transition:transform .3s,box-shadow .3s}
.world-back:hover{transform:translateY(-4px) rotate(-10deg);box-shadow:0 16px 34px rgba(255,79,163,.35)}
@media (hover:none){.g-overlay{opacity:1;transform:none;background:linear-gradient(180deg,rgba(9,9,9,0),rgba(9,9,9,.78))}}
@media (max-width:1020px){.nav-links{display:none}.nav-burger{display:flex}}
@media (max-width:920px){
.hero-grid{grid-template-columns:1fr;gap:2.6rem}
.hero{align-items:flex-start}
.hero-copy{padding-top:10px}
.g-card{margin-top:0}
.g-card[data-s="4"],.g-card[data-s="5"],.g-card[data-s="6"]{grid-column:span 6}
.g-card[data-s="7"],.g-card[data-s="8"],.g-card[data-s="12"]{grid-column:span 12}
.postcard{grid-template-columns:1fr}
.pc-left{border-right:0;border-bottom:1px dashed rgba(90,58,30,.35)}
.pc-right{min-height:150px}
}
@media (max-width:760px){
.doors{grid-template-columns:1fr;width:min(440px,100%)}
.kitty{width:84px;top:-52px}
.gate-inner{padding-top:88px}
.door--spain{margin-top:14px}
}
@media (max-width:700px){
.lb{padding:70px 14px 96px}
.lb-img{max-width:calc(100vw - 60px);max-height:56vh}
.lb-nav{top:auto;bottom:16px;transform:none;width:46px;height:46px}
.lb-nav--prev{left:18px}
.lb-nav--next{right:18px}
.lb-hint{display:none}
.note-date{display:none}
}
@media (max-width:620px){
.g-controls{position:static}
.footer-grid{flex-direction:column;text-align:center}
.shelf{grid-template-columns:1fr 1fr}
}
@media (max-width:480px){.shelf{grid-template-columns:1fr}.sound-label{display:none}.lb-top{padding:14px}.finale-quote{font-size:1.45rem}}
@media (prefers-reduced-motion:reduce){
*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
html{scroll-behavior:auto}
.grain{animation:none}
}
`;

export default App;
