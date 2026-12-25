// Dane gry: rasy, umiejętności, przedmioty, potwory, zadania. Tu najłatwiej zmieniać balans.
export const RACES = {
  czlowiek: { n: 'Człowiek', d: '+15% doświadczenia', sc: [1, 1, 1], skin: '#ffffff', xp: 1.15 },
  elf: { n: 'Elf', d: '+10% szybkości, +6% krytyka', sc: [0.93, 1.1, 0.93], skin: '#fff3e6', spd: 1.1, crit: 6 },
  krasnolud: { n: 'Krasnolud', d: '+20% życia, tańszy kowal', sc: [1.1, 0.86, 1.1], skin: '#ffe0cc', hp: 1.2, smith: 0.75 },
  ork: { n: 'Ork', d: '+12% obrażeń, +2% wampiryzmu', sc: [1.14, 1.08, 1.14], skin: '#6fd46a', dmg: 1.12, leech: 2 },
};
export const CLOAKS = ['#ffffff', '#6fa8ff', '#7ddc6a', '#c77dff', '#ffcf5c', '#555566'];

export const DIFF = {
  normalny: { n: 'Normalny', hp: 1, dmg: 1, loot: 0 },
  trudny: { n: 'Trudny', hp: 1.6, dmg: 1.5, loot: 1 },
  koszmar: { n: 'Koszmar', hp: 2.6, dmg: 2.1, loot: 2.2 },
};

// Aktywne umiejętności paladyna
export const SKILLS = [
  { id: 'bash', n: 'Uderzenie tarczą', lvl: 1, mana: 12, cd: 4, d: 'Szarża, która rani i ogłusza wrogów przed Tobą.' },
  { id: 'whirl', n: 'Wir ostrzy', lvl: 2, mana: 20, cd: 6, d: 'Obrót z mieczem. Rani wszystkich dookoła.' },
  { id: 'ground', n: 'Święta ziemia', lvl: 3, mana: 28, cd: 14, d: 'Krąg światła leczy Ciebie i pali wrogów.' },
  { id: 'hammer', n: 'Młot sądu', lvl: 5, mana: 38, cd: 18, d: 'Młot światła spada na najbliższą grupę wrogów.' },
];

// Drzewko: 3 gałęzie po 4 węzły. Kolejny węzeł wymaga 2 punktów w poprzednim.
export const TREE = [
  { n: 'Miecz', c: '#ff8f6b', nodes: [
    { id: 'sila', n: 'Siła', max: 5, d: r => `+${r * 6}% obrażeń` },
    { id: 'krwawywir', n: 'Krwawy wir', max: 3, d: r => `Wir ostrzy: +${r * 20}% obrażeń` },
    { id: 'kat', n: 'Kat', max: 3, d: r => `+${r * 4}% szansy na krytyka` },
    { id: 'egzekucja', n: 'Egzekucja', max: 1, d: r => `+${r * 40}% obrażeń wrogom poniżej 30% życia` },
  ] },
  { n: 'Tarcza', c: '#7fb4ff', nodes: [
    { id: 'hart', n: 'Hart', max: 5, d: r => `+${r * 8}% życia` },
    { id: 'mur', n: 'Mur', max: 3, d: r => `+${r * 12}% pancerza` },
    { id: 'grom', n: 'Grom tarczy', max: 3, d: r => `Ogłuszenie dłuższe o ${(r * 0.5).toFixed(1)} s` },
    { id: 'niezlom', n: 'Niezłomność', max: 1, d: () => 'Raz na 60 s śmiertelny cios zostawia Cię z 30% życia' },
  ] },
  { n: 'Światło', c: '#ffe07a', nodes: [
    { id: 'skupienie', n: 'Skupienie', max: 5, d: r => `+${r * 12}% odnowy many` },
    { id: 'uswiecenie', n: 'Uświęcenie', max: 3, d: r => `Święta ziemia: +${r * 25}% mocy` },
    { id: 'gniew', n: 'Młot gniewu', max: 3, d: r => `Młot sądu: +${r * 25}% obrażeń` },
    { id: 'aura', n: 'Aura świtu', max: 1, d: () => 'Pobliscy wrogowie stale płoną światłem' },
  ] },
];

export const RAR = [
  { n: 'Zwykły', c: '#d8d2c4', m: 1, aff: 0 },
  { n: 'Ulepszony', c: '#63b7ff', m: 1.25, aff: 2 },
  { n: 'Epicki', c: '#cf7bff', m: 1.6, aff: 3 },
  { n: 'Legendarny', c: '#ffab3d', m: 2.1, aff: 4 },
];
export const SLOTS = { bron: 'Broń', tarcza: 'Tarcza', helm: 'Hełm', zbroja: 'Zbroja', buty: 'Buty', pierscien: 'Pierścień' };
export const STAT = { dmg: 'obrażeń', armor: 'pancerza', hp: 'życia', crit: '% krytyka', haste: '% szybkości ataku', leech: '% wampiryzmu', regen: 'many/s', power: '% mocy umiejętności' };

// g: rodzaj gramatyczny (m/f/n) do odmiany przymiotników; mdl: nazwa modelu
export const BASES = [
  { s: 'bron', n: 'Miecz', g: 'm', mdl: 'sword_1handed', dmg: 9, spd: 1 },
  { s: 'bron', n: 'Topór', g: 'm', mdl: 'axe_1handed', dmg: 11, spd: 0.88 },
  { s: 'bron', n: 'Sztylet', g: 'm', mdl: 'dagger', dmg: 7, spd: 1.28 },
  { s: 'bron', n: 'Kościane ostrze', g: 'n', mdl: 'Skeleton_Blade', dmg: 10, spd: 0.95 },
  { s: 'bron', n: 'Wielki miecz', g: 'm', mdl: 'sword_2handed', dmg: 13, spd: 0.8 },
  { s: 'bron', n: 'Królewska klinga', g: 'f', mdl: 'sword_2handed_color', dmg: 12, spd: 0.86 },
  { s: 'bron', n: 'Wielki topór', g: 'm', mdl: 'axe_2handed', dmg: 15, spd: 0.72 },
  { s: 'bron', n: 'Rdzawy tasak', g: 'm', mdl: 'Skeleton_Axe', dmg: 12, spd: 0.84 },
  { s: 'bron', n: 'Szabla', g: 'f', mdl: 'w_ksiezyc', dmg: 9, spd: 1.1 },
  { s: 'bron', n: 'Kosa', g: 'f', mdl: 'w_kosa', dmg: 14, spd: 0.78 },
  { s: 'bron', n: 'Młot bojowy', g: 'm', mdl: 'w_mlot', dmg: 16, spd: 0.7 },
  { s: 'bron', n: 'Lodowe ostrze', g: 'n', mdl: 'w_lod', dmg: 10, spd: 1 },
  { s: 'bron', n: 'Halabarda', g: 'f', mdl: 'w_halabarda', dmg: 14, spd: 0.8 },
  { s: 'bron', n: 'Buzdygan', g: 'm', mdl: 'w_buzdygan', dmg: 11, spd: 0.92 },
  { s: 'bron', n: 'Flamberg', g: 'm', mdl: 'w_plomien', dmg: 12, spd: 0.88 },
  { s: 'bron', n: 'Klinga zmierzchu', g: 'f', mdl: 'w_zmierzch', dmg: 8, spd: 1.22 },
  { s: 'tarcza', n: 'Smocza tarcza', g: 'f', mdl: 't_smok', armor: 9 },
  { s: 'tarcza', n: 'Lodowa tarcza', g: 'f', mdl: 't_lod', armor: 7, hp: 8 },
  { s: 'tarcza', n: 'Tarcza z czaszką', g: 'f', mdl: 't_czaszka', armor: 8 },
  { s: 'tarcza', n: 'Tarcza dębu', g: 'f', mdl: 't_drzewo', armor: 6, hp: 12 },
  { s: 'helm', n: 'Rogaty hełm', g: 'm', mdl: 'h_rogi', armor: 5, hp: 8 }, { s: 'helm', n: 'Skrzydlaty hełm', g: 'm', mdl: 'h_skrzydla', armor: 4, hp: 13 }, { s: 'helm', n: 'Smocza maska', g: 'f', mdl: 'h_smok', armor: 7, hp: 5 },
  { s: 'zbroja', n: 'Smoczy pancerz', g: 'm', mdl: 'a_smok', armor: 11, hp: 14 }, { s: 'zbroja', n: 'Kościany pancerz', g: 'm', mdl: 'a_kosc', armor: 8, hp: 20 }, { s: 'zbroja', n: 'Lodowy pancerz', g: 'm', mdl: 'a_lod', armor: 10, hp: 14 },
  { s: 'tarcza', n: 'Okrągła tarcza', g: 'f', mdl: 'shield_round', armor: 6 },
  { s: 'tarcza', n: 'Tarcza straży', g: 'f', mdl: 'shield_square', armor: 8 },
  { s: 'tarcza', n: 'Kolczasta tarcza', g: 'f', mdl: 'shield_spikes', armor: 7 },
  { s: 'tarcza', n: 'Tarcza herbowa', g: 'f', mdl: 'shield_badge_color', armor: 9 },
  { s: 'tarcza', n: 'Trumienna tarcza', g: 'f', mdl: 'Skeleton_Shield_Large_A', armor: 10 },
  { s: 'helm', n: 'Hełm', g: 'm', armor: 4, hp: 10 }, { s: 'helm', n: 'Przyłbica', g: 'f', mdl: 'h_slonce', armor: 6, hp: 6 }, { s: 'helm', n: 'Korona', g: 'f', mdl: 'h_korona', armor: 2, hp: 18 },
  { s: 'zbroja', n: 'Kolczuga', g: 'f', armor: 8, hp: 16 }, { s: 'zbroja', n: 'Napierśnik', g: 'm', mdl: 'a_slonce', armor: 11, hp: 10 }, { s: 'zbroja', n: 'Płaszcz bojowy', g: 'm', armor: 5, hp: 26 },
  { s: 'buty', n: 'Buty', g: 'p', armor: 3, hp: 8 }, { s: 'buty', n: 'Nagolenniki', g: 'p', armor: 5, hp: 4 },
  { s: 'pierscien', n: 'Pierścień', g: 'm', hp: 12 }, { s: 'pierscien', n: 'Sygnet', g: 'm', dmg: 2 }, { s: 'pierscien', n: 'Obrączka', g: 'f', hp: 8, armor: 2 },
];
const adj = (r, m = 'y') => ({ m: r + m, f: r + 'a', n: r + (m === 'i' ? 'ie' : 'e'), p: r + (m === 'i' ? 'ie' : 'e') });
export const PRE = [
  [adj('Ostr'), 'dmg'], [adj('Krwaw'), 'leech'], [adj('Świetlist'), 'power'], [adj('Żelazn'), 'armor'], [adj('Pradawn'), 'hp'], [adj('Szybk', 'i'), 'haste'],
  [adj('Srebrn'), 'regen'], [adj('Zabójcz'), 'crit'], [adj('Płomienn'), 'dmg'], [adj('Runiczn'), 'power'], [adj('Niezłomn'), 'armor'], [adj('Leśn'), 'hp'],
  [adj('Burzow'), 'haste'], [adj('Mroczn'), 'leech'], [adj('Gwiezdn'), 'regen'], [adj('Bezlitosn'), 'crit'],
];
export const SUF = ['wilka', 'świtu', 'puszczy', 'kruka', 'starego króla', 'pogromcy', 'zmierzchu', 'dębu', 'pielgrzyma', 'niedźwiedzia', 'popiołów', 'strażnika', 'sokoła', 'Agarotu'];
// Legendy mają własną nazwę i efekt specjalny
export const LEG = [
  { s: 'bron', n: 'Świt Agarotu', mdl: 'swit', b: 'sword_1handed', fx: 'nova' }, { s: 'bron', n: 'Kieł Vharos', mdl: 'kiel', b: 'dagger', fx: 'burn' },
  { s: 'bron', n: 'Gniew Praojca', mdl: 'gniew', b: 'axe_2handed', fx: 'nova' }, { s: 'bron', n: 'Ostatnia Przysięga', mdl: 'przysiega', b: 'sword_2handed_color', fx: 'heal' },
  { s: 'tarcza', n: 'Egida Pierwszego Króla', mdl: 'egida', b: 'shield_badge_color', fx: 'thorns' }, { s: 'tarcza', n: 'Wieko Grabarza', mdl: 'Skeleton_Shield_Large_A', fx: 'heal' },
  { s: 'bron', n: 'Żniwiarz Dusz', mdl: 'w_kosa', fx: 'heal' }, { s: 'bron', n: 'Młot Pierwszego Świtu', mdl: 'w_mlot', fx: 'nova' }, { s: 'bron', n: 'Oddech Zimy', mdl: 'w_lod', fx: 'frost' }, { s: 'bron', n: 'Język Ognia', mdl: 'w_plomien', fx: 'burn' }, { s: 'bron', n: 'Ostrze Zmierzchu', mdl: 'w_zmierzch', fx: 'heal' }, { s: 'bron', n: 'Sierp Księżyca', mdl: 'w_ksiezyc', fx: 'nova' },
  { s: 'tarcza', n: 'Paszcza Vharos', mdl: 't_smok', fx: 'thorns' }, { s: 'tarcza', n: 'Serce Zimy', mdl: 't_lod', fx: 'frost' }, { s: 'helm', n: 'Oblicze Świtu', mdl: 'h_slonce', fx: 'nova' }, { s: 'helm', n: 'Czerep Smoka', mdl: 'h_smok', fx: 'burn' }, { s: 'helm', n: 'Skrzydła Posłańca', mdl: 'h_skrzydla', fx: 'swift' }, { s: 'zbroja', n: 'Pancerz Króla Słońca', mdl: 'a_slonce', fx: 'nova' }, { s: 'zbroja', n: 'Żebra Olbrzyma', mdl: 'a_kosc', fx: 'heal' }, { s: 'zbroja', n: 'Wieczny Lód', mdl: 'a_lod', fx: 'frost' },
  { s: 'helm', n: 'Korona Cichego Lasu', mdl: 'h_korona', fx: 'heal' }, { s: 'zbroja', n: 'Łuska Smoczycy', mdl: 'a_smok', fx: 'thorns' }, { s: 'buty', n: 'Kroki Wędrowca', fx: 'swift' }, { s: 'pierscien', n: 'Oko Okumena', fx: 'burn' },
];
export const FX = { nova: 'Ciosy czasem wywołują falę światła', burn: 'Trafieni wrogowie płoną', heal: 'Zabicie wroga leczy 5% życia', frost: 'Ciosy czasem zamrażają wroga na sekundę', thorns: 'Odbija 40% otrzymanych obrażeń', swift: '+15% szybkości ruchu' };

export const MOBS = {
  wilk: { n: 'Spaczony wilk', mdl: 'wolf', hp: 34, dmg: 6, spd: 5.4, rng: 1.9, xp: 12, sc: 0.95, wind: 0.35, cd: 1.3, r: 0.6, h: 1.7 },
  alfa: { n: 'Wilk alfa', mdl: 'wolf', hp: 130, dmg: 12, spd: 5.6, rng: 2.4, xp: 45, sc: 1.4, wind: 0.45, cd: 1.4, r: 0.9, h: 2.4, elite: 1, tint: '#b08cff' },
  pajak: { n: 'Zaraźliwy pająk', mdl: 'spider', hp: 28, dmg: 7, spd: 4.3, rng: 1.9, xp: 11, sc: 0.8, wind: 0.4, cd: 1.5, r: 0.7, h: 1.3, slow: 1 },
  matka: { n: 'Matka pająków', mdl: 'spider', hp: 210, dmg: 15, spd: 3.6, rng: 3.2, xp: 80, sc: 1.8, wind: 0.6, cd: 1.7, r: 1.4, h: 2.4, elite: 1, slow: 1, tint: '#ff8fd0' },
  kosciej: { n: 'Kościej', mdl: 'sk_minion', hp: 44, dmg: 9, spd: 3.6, rng: 1.9, xp: 16, sc: 0.95, wind: 0.45, cd: 1.6, r: 0.5, h: 2.5, wpn: 'Skeleton_Blade' },
  wojownik: { n: 'Kościany wojownik', mdl: 'sk_warrior', hp: 92, dmg: 15, spd: 3, rng: 2.3, xp: 28, sc: 1.08, wind: 0.65, cd: 2, r: 0.6, h: 2.8, wpn: 'Skeleton_Axe', shd: 'Skeleton_Shield_Large_A' },
  lucznik: { n: 'Nocny łotr', mdl: 'sk_rogue', hp: 50, dmg: 11, spd: 4.8, rng: 1.9, xp: 22, sc: 0.98, wind: 0.3, cd: 1.1, r: 0.5, h: 2.5, wpn: 'dagger' },
  nekromanta: { n: 'Nekromanta', mdl: 'sk_mage', hp: 56, dmg: 14, spd: 2.8, rng: 11, xp: 30, sc: 1, wind: 0.7, cd: 2.4, r: 0.5, h: 2.9, wpn: 'Skeleton_Staff', ranged: 1 },
  krypta: { n: 'Pan Krypty', mdl: 'sk_warrior', hp: 340, dmg: 22, spd: 3.2, rng: 3, xp: 130, sc: 1.6, wind: 0.75, cd: 1.9, r: 1, h: 3.9, elite: 1, wpn: 'w_kosa', helm: 'h_smok', tint: '#a8ffd8' },
};

// Zadania główne idą po kolei, poboczne w dowolnej kolejności
export const QUESTS = {
  g1: { main: 1, n: 'Głos puszczy', d: 'Porozmawiaj z Mirael w obozie.', need: 1, at: [-5, 62] },
  g2: { main: 1, n: 'Wataha', d: 'Zabij spaczone wilki na zachodniej polanie.', need: 8, at: [-38, 30], xp: 70, gold: 60 },
  g3: { main: 1, n: 'Kryształy Okumena', d: 'Zniszcz kryształy spaczenia na cmentarzysku.', need: 3, at: [-30, -26], xp: 180, gold: 140 },
  g4: { main: 1, n: 'Zaraza Puszczy', d: 'Przejdź przez bramę na północy i pokonaj smoczycę Vharos.', need: 1, at: [0, -84], xp: 500, gold: 400 },
  g5: { main: 1, n: 'Las oddycha', d: 'Wróć do Mirael.', need: 1, at: [-5, 62], xp: 100, gold: 200 },
  p1: { n: 'Zioła dla obozu', d: 'Zbierz srebrzenie rosnące w lesie.', need: 5, xp: 90, gold: 80, giver: 'Borin' },
  p2: { n: 'Gniazdo', d: 'Zabij Matkę pająków na wschodzie.', need: 1, at: [44, 8], xp: 140, gold: 120, giver: 'Sorel' },
  p3: { n: 'Pan Krypty', d: 'Pokonaj władcę cmentarzyska.', need: 1, at: [-44, -36], xp: 180, gold: 150, giver: 'Sorel' },
};
export const TALK = {
  g1: ['Żyjesz, paladynie? Dobrze. Las wokół nas już prawie nie.', 'Okumen zstąpił na Agarot i rozdał krainy swoim sługom. Puszczę dostała smoczyca Vharos. Wszystko, co tu rosło, zgniło od jej oddechu.', 'Zacznij od watahy na zachodzie. Te wilki były kiedyś strażnikami lasu. Skróć ich mękę.'],
  g2: ['Słyszysz? Pierwszy raz od miesięcy nie wyją.', 'Brama do leża Vharos stoi zamknięta. Trzymają ją trzy kryształy na cmentarzysku, na północnym zachodzie. Roztrzaskaj je.', 'Uważaj na nekromantów. Biją z daleka, więc podchodź szybko.'],
  g3: ['Brama pękła! Idź na północ, za dwa kamienne filary.', 'Vharos zieje ogniem. Gdy ziemia zapłonie na czerwono, uciekaj z tego miejsca.', 'Zanim wejdziesz, zajrzyj do Borina po lepszą broń. I niech światło Cię prowadzi.'],
  g4: ['Spójrz! Trawa. Prawdziwa, zielona trawa.', 'Puszcza jest wolna. Zostały pustynia, góry i lodowe pustkowia, a za nimi sam Okumen.', 'Odpocznij. A jeśli chcesz sprawdzić siły, brama wciąż stoi otworem. Echo Vharos wraca silniejsze.'],
  wait: ['Droga jest przed Tobą. Wróć, gdy skończysz.'],
  done: ['Puszcza jest wolna dzięki Tobie. Następna kraina czeka.'],
  p1: ['Borin jestem, kowal. Ulepszę Ci sprzęt za parę monet.', 'I mam prośbę. W lesie rośnie srebrzeń, takie świecące ziele. Przynieś pięć, a ranni w obozie dożyją rana.'],
  p2: ['Sorel. Zwiadowca. Gadam mało.', 'Na wschodzie gniazduje Matka pająków. A na cmentarzysku siedzi Pan Krypty. Za oboje płacę.'],
};
