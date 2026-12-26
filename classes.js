// Klasy: statystyki, umiejętności i drzewka. Umiejętności opisują dane, a wykonuje je skills.js.
// k: rodzaj (proj, nova, spot, zone, dash, line, chain, buff, heal, shield, summon, revive, miracle)
// Siła p to mnożnik obrażeń postaci. Każda kolejna ranga dodaje 25%.
const S = (id, n, ic, mana, cd, k, d, o = {}) => ({ id, ic, mana, cd, k, d, ...o, n, cnt: o.n }); // n: nazwa, cnt: ile sztuk
export const SKILL = Object.fromEntries([
  // Paladyn
  S('bash', 'Uderzenie tarczą', 'shield', 12, 4, 'dash', 'Szarża z tarczą. Rani, odrzuca i ogłusza.', { p: 1.6, len: 0.24, v: 17, r: 3.3, half: 1.35, stun: 1.6, push: 14, up: 5, c: '#9fc8ff', an: 'Block_Attack', snd: 'bash' }),
  S('whirl', 'Wir ostrzy', 'spin', 20, 6, 'nova', 'Cztery obroty z mieczem ranią wszystkich dookoła.', { p: 0.72, hits: 4, every: 0.23, r: 3.8, push: 4, c: '#ffd0a0', an: '2H_Melee_Attack_Spinning', ad: 0.95, snd: 'swing' }),
  S('leap', 'Skok bohatera', 'boot', 24, 9, 'dash', 'Wielki skok. Lądowanie rozbija wszystko dookoła.', { p: 2.4, len: 0.5, v: 17, jump: 4, r: 4.6, stun: 0.8, push: 9, up: 8, c: '#ffe58a', an: '2H_Melee_Attack_Chop', snd: 'boom' }),
  S('fury', 'Boski szał', 'flame', 26, 22, 'buff', 'Przez 8 s zadajesz 35% więcej obrażeń i bijesz szybciej.', { dur: 8, b: { dmg: 0.35, haste: 30 }, c: '#ffb04a' }),
  S('disc', 'Rzut tarczą', 'orb', 18, 6, 'chain', 'Tarcza odbija się między pięcioma wrogami i ich ogłusza.', { p: 1.1, n: 5, jump: 7, stun: 0.6, c: '#bcd8ff', snd: 'bash' }),
  S('cry', 'Okrzyk straży', 'star', 22, 20, 'buff', 'Drużyna dostaje 40% pancerza i 10% obrażeń na 12 s.', { dur: 12, party: 1, b: { armor: 0.4, dmg: 0.1 }, c: '#7fb4ff' }),
  S('bulwark', 'Mur światła', 'wall', 28, 16, 'shield', 'Osłona pochłania obrażenia równe 40% życia.', { pct: 0.4, dur: 10, c: '#a8c8ff' }),
  S('ground', 'Święta ziemia', 'sun', 28, 14, 'zone', 'Krąg światła leczy drużynę i pali wrogów.', { p: 0.38, r: 4.6, dur: 6, every: 0.5, heal: 0.035, c: '#ffd95e' }),
  S('hammer', 'Młot sądu', 'hammer', 38, 18, 'spot', 'Młot światła spada na grupę wrogów.', { p: 4.2, r: 5.2, delay: 0.75, look: 'hammer', stun: 1.4, push: 9, up: 10, c: '#ffe58a' }),
  S('judge', 'Sąd niebios', 'bolt', 55, 40, 'spot', 'Osiem słupów światła uderza w okolicy.', { p: 2.6, r: 3.2, delay: 0.35, n: 8, spread: 8, every: 0.18, look: 'pillar', stun: 0.6, c: '#fff0a8' }),
  // Czarodziej
  S('fireball', 'Kula ognia', 'flame', 14, 2.5, 'proj', 'Wybucha przy trafieniu i podpala wrogów.', { p: 1.7, v: 19, boom: 3.2, burn: 3, size: 1.9, push: 4, c: '#ff8a3a' }),
  S('pillar', 'Słup ognia', 'flame', 24, 7, 'spot', 'Ogień wystrzela spod nóg wrogów.', { p: 2.7, r: 3.4, delay: 0.5, look: 'fire', burn: 3, up: 8, c: '#ff7a2a' }),
  S('lavafield', 'Morze ognia', 'drop', 34, 15, 'zone', 'Ziemia płonie przez 7 s i podpala wrogów.', { p: 0.5, r: 5, dur: 7, every: 0.45, burn: 1.5, aim: 1, c: '#ff5a1c' }),
  S('meteor', 'Meteor', 'star', 48, 20, 'spot', 'Ognisty głaz niszczy wszystko w miejscu upadku.', { p: 6, r: 6, delay: 0.9, look: 'meteor', burn: 4, stun: 1, push: 12, up: 10, c: '#ff8a3a' }),
  S('frost', 'Lodowa nova', 'snow', 22, 8, 'nova', 'Zamraża wszystkich dookoła.', { p: 1.2, r: 5.4, stun: 2, c: '#9fdcff', an: 'Spellcast_Raise', snd: 'shatter' }),
  S('shards', 'Lodowe kolce', 'arrow', 20, 4.5, 'proj', 'Pięć sopli przebija wrogów i ich spowalnia.', { p: 0.95, v: 24, n: 5, spread: 0.55, pierce: 3, slow: 2, size: 1.1, c: '#bfeaff' }),
  S('blizzard', 'Zamieć', 'snow', 40, 18, 'zone', 'Śnieżyca krąży wokół Ciebie przez 8 s.', { p: 0.42, r: 6.4, dur: 8, every: 0.5, slow: 1, follow: 1, c: '#a8e0ff' }),
  S('chain', 'Łańcuch błyskawic', 'bolt', 26, 6, 'chain', 'Piorun przeskakuje między sześcioma wrogami.', { p: 1.6, n: 6, jump: 7.5, stun: 0.3, c: '#c7a8ff', snd: 'zap' }),
  S('ballling', 'Kula piorunów', 'orb', 32, 10, 'proj', 'Wolna kula razi wszystko, obok czego przelatuje.', { p: 0.8, v: 6.5, pierce: 99, size: 3.2, wide: 2.8, again: 0.35, life: 2.6, c: '#a88aff' }),
  S('blink', 'Teleport', 'boot', 16, 7, 'dash', 'Znikasz i pojawiasz się dalej, rażąc wrogów.', { p: 0.9, len: 0.12, v: 60, inv: 0.5, r: 3, c: '#c79bff', snd: 'holy' }),
  S('manashield', 'Tarcza many', 'shield', 30, 18, 'shield', 'Osłona pochłania obrażenia równe 45% życia.', { pct: 0.45, dur: 12, c: '#8aa8ff' }),
  S('blackhole', 'Czarna dziura', 'vortex', 52, 30, 'zone', 'Wciąga wrogów, a na końcu wybucha.', { p: 0.55, r: 7, dur: 4, every: 0.35, pull: 9, end: 4.5, aim: 1, c: '#8a4aff' }),
  // Uzdrowiciel
  S('heal', 'Uzdrowienie', 'heart', 22, 5, 'heal', 'Leczy Ciebie i sojuszników w pobliżu o 28% życia.', { pct: 0.28, r: 16, c: '#9bff8a' }),
  S('dawn', 'Promień świtu', 'sun', 20, 5, 'line', 'Fala światła rani wszystkich w linii.', { p: 2.4, len: 14, w: 1.7, push: 6, c: '#ffe58a', snd: 'holy' }),
  S('smite', 'Święty ogień', 'flame', 24, 7, 'spot', 'Białe płomienie spadają na wrogów.', { p: 2.8, r: 3.6, delay: 0.4, look: 'pillar', burn: 3, c: '#fff0b0' }),
  S('blind', 'Oślepienie', 'eye', 26, 13, 'nova', 'Błysk ogłusza wszystkich dookoła na 2,5 s.', { p: 0.7, r: 6.5, stun: 2.5, c: '#ffffff', an: 'Spellcast_Raise', snd: 'holy' }),
  S('dome', 'Tarcza światła', 'shield', 30, 14, 'shield', 'Osłona dla całej drużyny, 30% życia.', { pct: 0.3, dur: 10, party: 1, c: '#ffe9a0' }),
  S('circle', 'Krąg życia', 'sun', 34, 18, 'zone', 'Przez 8 s leczy wszystkich, którzy w nim stoją.', { p: 0.2, r: 5.4, dur: 8, every: 0.5, heal: 0.05, c: '#8aff9a' }),
  S('bless', 'Błogosławieństwo', 'star', 28, 24, 'buff', 'Drużyna zadaje 25% więcej obrażeń przez 14 s.', { dur: 14, party: 1, b: { dmg: 0.25, haste: 10 }, c: '#ffe07a' }),
  S('rays', 'Deszcz światła', 'bolt', 46, 26, 'spot', 'Dziesięć promieni razi wrogów w okolicy.', { p: 1.8, r: 2.8, delay: 0.3, n: 10, spread: 7, every: 0.16, look: 'pillar', c: '#fff6c8' }),
  S('revive', 'Wskrzeszenie', 'wing', 35, 30, 'revive', 'Podnosi jednego poległego sojusznika. Gdy wszyscy stoją, mocno leczy najsłabszego.', { pct: 0.55, r: 22, c: '#fff0a0' }),
  S('miracle', 'Cud', 'crown', 60, 600, 'miracle', 'Wskrzesza całą drużynę i odnawia jej pełne życie. Odnowa 10 minut.', { c: '#fff6d0' }),
  // Łotr
  S('multi', 'Wielostrzał', 'arrow', 14, 3, 'proj', 'Wachlarz siedmiu strzał.', { p: 0.75, v: 28, n: 7, spread: 0.95, size: 0.8, arrow: 1, c: '#e8f4b0' }),
  S('poison', 'Zatruta strzała', 'drop', 14, 5, 'proj', 'Wybucha chmurą jadu, który pali przez 6 s.', { p: 1.1, v: 26, boom: 3, burn: 6, size: 1, arrow: 1, c: '#9bff5a' }),
  S('pierce', 'Strzała przebicia', 'arrow', 22, 7, 'proj', 'Przeszywa wszystkich na swojej drodze.', { p: 2.6, v: 38, pierce: 99, wide: 1.1, push: 13, up: 4, size: 1.8, arrow: 1, c: '#ffe07a' }),
  S('explosive', 'Wybuchowa strzała', 'flame', 26, 9, 'proj', 'Potężny wybuch w miejscu trafienia.', { p: 2.9, v: 24, boom: 4.4, burn: 2, push: 11, up: 8, size: 1.6, arrow: 1, c: '#ff9a4a' }),
  S('rain', 'Deszcz strzał', 'arrow', 38, 16, 'spot', 'Strzały zasypują wybrane miejsce.', { p: 0.85, r: 4.6, delay: 0.45, n: 9, spread: 1.6, every: 0.2, look: 'arrows', slow: 1, c: '#e8f4b0' }),
  S('shadow', 'Krok cienia', 'boot', 16, 6, 'dash', 'Skok i chwila niewidzialności. Następny atak to krytyk.', { len: 0.2, v: 32, inv: 1.4, crit: 1, c: '#8a6aff', snd: 'dodge' }),
  S('trap', 'Wnyki', 'skull', 20, 9, 'zone', 'Pułapka wybucha, gdy ktoś w nią wejdzie, i unieruchamia na 3 s.', { p: 2.2, r: 3.4, dur: 20, every: 0.2, trap: 1, stun: 3, c: '#ffb04a' }),
  S('smoke', 'Zasłona dymna', 'vortex', 24, 16, 'nova', 'Ogłusza wrogów i ukrywa Cię na 2 s.', { p: 0.4, r: 5, stun: 1.8, inv: 2, c: '#9a92b8', snd: 'dodge' }),
  S('frenzy', 'Szał łowcy', 'eye', 24, 22, 'buff', 'Przez 9 s strzelasz o 60% szybciej.', { dur: 9, b: { haste: 60, spd: 0.15 }, c: '#ffcf5c' }),
  S('blades', 'Taniec ostrzy', 'spin', 26, 9, 'nova', 'Sześć szybkich cięć dookoła.', { p: 0.6, hits: 6, every: 0.13, r: 3.6, push: 1, c: '#d0b8ff', an: '2H_Melee_Attack_Spinning', ad: 0.85, snd: 'swing' }),
  // Przywoływacz
  S('wolves', 'Duchy wilków', 'paw', 24, 10, 'summon', 'Przywołuje dwa widmowe wilki na 30 s.', { pet: 'wilk', n: 2, max: 3, dur: 30, c: '#6ff0cf' }),
  S('guardian', 'Kamienny strażnik', 'wall', 32, 18, 'summon', 'Potężny strażnik skupia na sobie wrogów.', { pet: 'straz', n: 1, max: 1, dur: 40, c: '#c9b8a0' }),
  S('owl', 'Widmowy orzeł', 'wing', 26, 14, 'summon', 'Orzeł ciska we wrogów świetliste pociski.', { pet: 'orzel', n: 1, max: 2, dur: 30, c: '#a8d0ff' }),
  S('bear', 'Duch niedźwiedzia', 'paw', 36, 22, 'summon', 'Niedźwiedź uderza obszarowo i ogłusza.', { pet: 'mis', n: 1, max: 1, dur: 35, c: '#ffcf8a' }),
  S('dragon', 'Duch smoka', 'flame', 52, 30, 'spot', 'Widmowa smoczyca przelatuje i pali wrogów.', { p: 1.6, r: 3.6, delay: 0.7, n: 8, line: 1, spread: 9, every: 0.12, look: 'dragon', burn: 4, c: '#6ff0cf' }),
  S('swarm', 'Rój dusz', 'skull', 24, 6, 'proj', 'Osiem dusz samo szuka celów i leczy Cię za trafienia.', { p: 0.7, v: 11, n: 8, spread: 2.6, homing: 1, life: 3, leech: 0.012, size: 1, c: '#6ff0cf' }),
  S('curse', 'Klątwa', 'eye', 26, 13, 'zone', 'Wrogowie w kręgu słabną i tracą życie.', { p: 0.42, r: 5, dur: 7, every: 0.5, slow: 1, aim: 1, c: '#b04aff' }),
  S('soulburst', 'Wybuch dusz', 'star', 30, 11, 'nova', 'Dusze eksplodują wokół Ciebie i Twoich duchów.', { p: 2.1, r: 4.8, push: 9, up: 6, pets: 1, c: '#8affe0', an: 'Spellcast_Raise', snd: 'boom' }),
  S('bond', 'Więź życia', 'heart', 26, 12, 'heal', 'Leczy Ciebie, duchy i sojuszników o 24% życia.', { pct: 0.24, r: 14, pets: 1, c: '#9bffc8' }),
  S('packcall', 'Zew stada', 'crown', 30, 24, 'buff', 'Ty i duchy zadajecie 40% więcej obrażeń przez 10 s.', { dur: 10, b: { dmg: 0.4, haste: 15 }, c: '#6ff0cf' }),
].map(s => [s.id, s]));

const N = {
  dmg: ['sila', 5, r => `+${r * 6}% obrażeń`], crit: ['kat', 3, r => `+${r * 4}% szansy na krytyka`], exe: ['egzekucja', 1, r => `+${r * 40}% obrażeń wrogom poniżej 30% życia`],
  hp: ['hart', 5, r => `+${r * 8}% życia`], arm: ['mur', 3, r => `+${r * 12}% pancerza`], last: ['niezlom', 1, () => 'Raz na 60 s śmiertelny cios zostawia Cię z 30% życia'],
  mana: ['skupienie', 5, r => `+${r * 12}% odnowy many`], cdr: ['tempo', 3, r => `Umiejętności odnawiają się o ${r * 6}% szybciej`], aura: ['aura', 1, () => 'Pobliscy wrogowie stale tracą życie'], pow: ['moc', 3, r => `+${r * 8}% mocy umiejętności`], leech: ['krew', 3, r => `+${r}% wampiryzmu`],
};
const P = (k, n) => ({ id: N[k][0], n, max: N[k][1], d: N[k][2] }), A = id => ({ id, sk: 1, n: SKILL[id].n, max: 3, d: () => SKILL[id].d }), X = (id, n, d) => ({ id, n, max: 1, d: () => d });
const br = (n, c, ...nodes) => ({ n, c, nodes });
export const TIER = [0, 1, 3, 5, 7, 9, 12, 14]; // ile punktów w gałęzi otwiera kolejny węzeł
export const CLASSES = {
  paladyn: { n: 'Paladyn', tough: 0.84, kind: 'paladyn', mdl: 'knight', d: 'Miecz i tarcza. Wytrzymały, ogłusza i leczy światłem.', hp: 1.2, dmg: 1, mp: 50, start: ['Miecz rekruta', 'sword_1handed'], first: 'bash',
    tree: [br('Miecz', '#ff8f6b', A('whirl'), P('dmg', 'Siła'), A('leap'), P('crit', 'Kat'), A('fury'), P('leech', 'Krwawe ostrze'), P('exe', 'Egzekucja')), br('Tarcza', '#7fb4ff', A('bash'), P('hp', 'Hart'), A('disc'), P('arm', 'Mur'), A('cry'), A('bulwark'), P('last', 'Niezłomność')), br('Światło', '#ffe07a', A('ground'), P('mana', 'Skupienie'), A('hammer'), P('pow', 'Uświęcenie'), P('cdr', 'Gorliwość'), A('judge'), P('aura', 'Aura świtu'))] },
  mag: { n: 'Czarodziej', kind: 'caster', mdl: 'mage', d: 'Ogień, lód i pioruny z dystansu. Ogromne obrażenia, mało życia.', hp: 0.82, dmg: 1.08, mp: 80, start: ['Kostur ucznia', 'staff_A'], bolt: '#ff9a4a', first: 'fireball',
    tree: [br('Ogień', '#ff8f4a', A('fireball'), P('dmg', 'Żar'), A('pillar'), P('crit', 'Iskra'), A('lavafield'), A('meteor'), P('exe', 'Spopielenie')), br('Lód', '#8fd8ff', A('frost'), P('hp', 'Lodowa skóra'), A('shards'), P('arm', 'Szron'), A('manashield'), A('blizzard'), P('last', 'Lodowa trumna')), br('Burza', '#c79bff', A('chain'), P('mana', 'Prąd many'), A('blink'), P('cdr', 'Szybkie myśli'), A('ballling'), A('blackhole'), X('echo', 'Echo czaru', '20% szans, że umiejętność nie zużyje odnowy'))] },
  uzdr: { n: 'Uzdrowiciel', kind: 'caster', mdl: 'mage', d: 'Leczy, osłania i wskrzesza drużynę, a wrogów razi świtem.', hp: 0.95, dmg: 0.92, mp: 95, start: ['Laska akolity', 'staff_B'], bolt: '#ffe58a', first: 'heal',
    tree: [br('Świt', '#ffd35c', A('dawn'), P('dmg', 'Blask'), A('smite'), P('crit', 'Jasny wzrok'), A('blind'), A('rays'), P('exe', 'Osąd')), br('Opieka', '#9bd85c', A('heal'), P('hp', 'Hart ducha'), A('dome'), P('arm', 'Szata świętych'), A('circle'), P('pow', 'Ciepłe dłonie'), P('last', 'Anioł stróż')), br('Wiara', '#a8c8ff', A('revive'), P('mana', 'Modlitwa'), A('bless'), P('cdr', 'Natchnienie'), A('miracle'), P('aura', 'Aura świtu'))] },
  lotr: { n: 'Łotr', kind: 'lotr', mdl: 'rogue', d: 'Łucznik. Szybki, celny i nieuchwytny.', hp: 0.92, dmg: 1.05, mp: 60, spd: 1.08, crit: 6, start: ['Łuk czeladnika', 'bow_A_withString'], bolt: '#d9f0a0', first: 'multi',
    tree: [br('Celność', '#ffcf5c', A('multi'), P('dmg', 'Mocny naciąg'), A('pierce'), P('crit', 'Sokole oko'), A('explosive'), A('rain'), P('exe', 'Łaska')), br('Cień', '#b08cff', A('shadow'), P('hp', 'Kocie ruchy'), A('smoke'), P('arm', 'Twarda skóra'), A('blades'), P('leech', 'Zatrute ostrza'), P('last', 'Drugie życie')), br('Łowy', '#9bd85c', A('poison'), P('mana', 'Oddech łowcy'), A('trap'), P('cdr', 'Lekka stopa'), A('frenzy'), P('pow', 'Fortele'), X('grad', 'Potrójny strzał', 'Zwykły atak wypuszcza trzy strzały'))] },
  przyw: { n: 'Przywoływacz', kind: 'caster', mdl: 'mage', d: 'Wzywa mistyczne duchy, które walczą u jego boku.', hp: 0.95, dmg: 0.95, mp: 85, start: ['Kościany kostur', 'staff_A'], bolt: '#6ff0cf', first: 'wolves',
    tree: [br('Stado', '#6ff0cf', A('wolves'), P('dmg', 'Więź'), A('owl'), P('crit', 'Dzikie kły'), A('packcall'), A('bear'), X('legion', 'Legion', 'Możesz mieć o jednego wilka i jednego orła więcej')), br('Kamień', '#c9b8a0', A('guardian'), P('hp', 'Rdzeń'), A('bond'), P('arm', 'Runy ochronne'), P('leech', 'Pakt krwi'), P('cdr', 'Szybkie rytuały'), P('last', 'Dusza zastępcza')), br('Zaświaty', '#c79bff', A('swarm'), P('mana', 'Szept duchów'), A('curse'), P('pow', 'Moc zaświatów'), A('soulburst'), A('dragon'), P('aura', 'Zimny dotyk'))] },
};
export const okItem = (b, cls) => !b.c || b.c === CLASSES[cls].kind;
export const branchPts = (b, t) => b.nodes.reduce((s, n) => s + (t[n.id] || 0), 0);
export const PETS = {
  wilk: { mdl: 'wolf', n: 'Duch wilka', sc: 1, hp: 0.38, p: 0.34, spd: 7.5, rng: 2, cd: 0.9, tint: '#6ff0cf', h: 1.8 }, straz: { mdl: 'sk_warrior', n: 'Strażnik', sc: 1.35, hp: 1.35, p: 0.52, spd: 5, rng: 2.8, cd: 1.5, tint: '#d8c8a8', h: 3.5, taunt: 1, wpn: 'w_mlot', armor: 'a_lod', aoe: 1 },
  orzel: { mdl: 'eagle', n: 'Widmowy orzeł', sc: 0.6, hp: 0.3, p: 0.42, spd: 7.5, rng: 9, cd: 1.1, tint: '#a8d0ff', h: 3, fly: 1.7, ranged: '#a8d0ff' }, mis: { mdl: 'bear', n: 'Duch niedźwiedzia', sc: 1.35, hp: 1.05, p: 0.85, spd: 5.6, rng: 2.9, cd: 1.5, tint: '#ffcf8a', h: 2.6, aoe: 1, stun: 0.5, taunt: 1 },
};
export const ICON = {
  shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 7v9M8.500 11h7"/>', spin: '<path d="M20 12a8 8 0 1 1-3-6.200M17 2v4h-4M12 8a4 4 0 1 0 4 4"/>', boot: '<path d="M8 3v10l-4 3v4h16v-3l-6-3V3zM4 17h9"/>', flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-8z"/>', orb: '<circle cx="12" cy="12" r="7"/><path d="M9 9a4 4 0 0 1 4-1M12 1.500v2M12 20.500v2M1.500 12h2M20.500 12h2"/>', star: '<path d="M12 3l2.600 6 6.400.500-5 4.200 1.600 6.300-5.600-3.500L6.400 20 8 13.700 3 9.500 9.400 9z"/>', wall: '<path d="M4 6h16v13H4zM4 10.500h16M4 15h16M10 6v4.500M15 10.500V15M9 15v4"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2 2M16.700 16.700l2 2M18.700 5.300l-2 2M7.300 16.700l-2 2"/>', hammer: '<path d="M6 4h12v6H6zM12 10v11"/>', bolt: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>', drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 15a3 3 0 0 0 3 3"/>', snow: '<path d="M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200L3.800 16.800M9.500 4l2.500 2 2.500-2M9.500 20l2.500-2 2.500 2"/>', arrow: '<path d="M4 20L19 5M12 4h8v8M4 15v5h5"/>', vortex: '<path d="M12 12a2 2 0 1 1 2 2 5 5 0 1 1 3-7 8 8 0 1 1-9-3"/>', heart: '<path d="M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 20z"/>', eye: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>', wing: '<path d="M4 19c0-9 6-14 16-15-1 4-3 5-5 6 1 0 2 0 3-.500-1 4-4 5-6 5.500 1 .500 1.500.500 2.500.500C12 19 8 19 4 19z"/>', crown: '<path d="M4 18h16l1-11-5 4-4-7-4 7-5-4z"/>', skull: '<path d="M12 3a7.500 7.500 0 0 0-4.500 13.500V20h9v-3.500A7.500 7.500 0 0 0 12 3zM10.500 20v-2.500M13.500 20v-2.500"/><circle cx="9" cy="11" r="1.500"/><circle cx="15" cy="11" r="1.500"/>', paw: '<path d="M8 15c0-2.500 2-4 4-4s4 1.500 4 4-1.500 4-4 4-4-1.500-4-4z"/><circle cx="6" cy="10" r="1.600"/><circle cx="10" cy="6" r="1.700"/><circle cx="14.500" cy="6" r="1.700"/><circle cx="18" cy="10" r="1.600"/>',
};
