// Dane gry: rasy, umiejętności, przedmioty, potwory, zadania. Tu najłatwiej zmieniać balans.
export const RACES = {
  czlowiek: { n: 'Człowiek', d: '+15% doświadczenia', sc: [1, 1, 1], skin: '#ffffff', xp: 1.15 },
  elf: { n: 'Elf', d: '+10% szybkości, +6% krytyka', sc: [0.93, 1.1, 0.93], skin: '#fff3e6', spd: 1.1, crit: 6 },
  krasnolud: { n: 'Krasnolud', d: '+20% życia, tańszy kowal', sc: [1.1, 0.86, 1.1], skin: '#ffe0cc', hp: 1.2, smith: 0.75 },
  ork: { n: 'Ork', d: '+12% obrażeń, +2% wampiryzmu', sc: [1.14, 1.08, 1.14], skin: '#6fd46a', dmg: 1.12, leech: 2 },
};
export const CLOAKS = ['#ffffff', '#6fa8ff', '#7ddc6a', '#c77dff', '#ffcf5c', '#555566', '#2fb5a8', '#ff8a3c', '#ff7fb0', '#f1ead8', '#7a4a2c', '#17151d'];

export const DIFF = {
  latwy: { n: 'Łatwy', hp: 1, dmg: 1, loot: 0 },
  normalny: { n: 'Normalny', hp: 1.5, dmg: 1.7, loot: 0 },
  trudny: { n: 'Trudny', hp: 2.1, dmg: 2.4, loot: 1 },
  koszmar: { n: 'Koszmar', hp: 3.3, dmg: 3.4, loot: 2.2 },
};

export const RAR = [
  { n: 'Zwykły', c: '#d8d2c4', m: 1, aff: 0 },
  { n: 'Ulepszony', c: '#63b7ff', m: 1.25, aff: 2 },
  { n: 'Epicki', c: '#cf7bff', m: 1.6, aff: 3 },
  { n: 'Legendarny', c: '#ffab3d', m: 2.1, aff: 4 },
];
export const SLOTS = { bron: 'Broń', tarcza: 'Druga ręka', helm: 'Hełm', zbroja: 'Zbroja', buty: 'Buty', pierscien: 'Pierścień' };
export const STAT = { dmg: 'obrażeń', armor: 'pancerza', hp: 'życia', crit: '% krytyka', haste: '% szybkości ataku', leech: '% wampiryzmu', regen: 'many/s', power: '% mocy umiejętności' };

// g: rodzaj gramatyczny (m/f/n) do odmiany przymiotników; mdl: nazwa modelu
// c: klasy, które mogą używać (brak = wszystkie)
export const BASES = [
  { s: 'bron', n: 'Kostur', g: 'm', mdl: 'staff_A', dmg: 9, spd: 1, c: 'caster' }, { s: 'bron', n: 'Laska maga', g: 'f', mdl: 'staff_B', dmg: 10, spd: 1, c: 'caster' }, { s: 'bron', n: 'Różdżka', g: 'f', mdl: 'wand_A', dmg: 7, spd: 1.3, c: 'caster' },
  { s: 'bron', n: 'Laska ognia', g: 'f', mdl: 'l_ogien', dmg: 12, spd: 0.9, c: 'caster' }, { s: 'bron', n: 'Laska księżyca', g: 'f', mdl: 'l_ksiezyc', dmg: 10, spd: 1.05, c: 'caster' }, { s: 'bron', n: 'Laska życia', g: 'f', mdl: 'l_zycie', dmg: 9, spd: 1.1, c: 'caster' }, { s: 'bron', n: 'Laska z czaszką', g: 'f', mdl: 'l_czaszka', dmg: 11, spd: 0.96, c: 'caster' }, { s: 'bron', n: 'Laska burzy', g: 'f', mdl: 'l_burza', dmg: 11, spd: 1, c: 'caster' },
  { s: 'bron', n: 'Łuk myśliwski', g: 'm', mdl: 'bow_A_withString', dmg: 8, spd: 1.1, c: 'lotr' }, { s: 'bron', n: 'Łuk bojowy', g: 'm', mdl: 'bow_B_withString', dmg: 11, spd: 0.92, c: 'lotr' }, { s: 'bron', n: 'Łuk elfów', g: 'm', mdl: 'b_elf', dmg: 8, spd: 1.25, c: 'lotr' }, { s: 'bron', n: 'Smoczy łuk', g: 'm', mdl: 'b_smok', dmg: 13, spd: 0.82, c: 'lotr' }, { s: 'bron', n: 'Lodowy łuk', g: 'm', mdl: 'b_lod', dmg: 10, spd: 1, c: 'lotr' }, { s: 'bron', n: 'Łuk cienia', g: 'm', mdl: 'b_cien', dmg: 9, spd: 1.15, c: 'lotr' },
  { s: 'tarcza', n: 'Księga ognia', g: 'f', mdl: 'o_ogien', dmg: 2, hp: 6, c: 'caster' }, { s: 'tarcza', n: 'Księga życia', g: 'f', mdl: 'o_zycie', hp: 16, c: 'caster' }, { s: 'tarcza', n: 'Księga dusz', g: 'f', mdl: 'o_dusze', dmg: 2, armor: 4, c: 'caster' }, { s: 'tarcza', n: 'Kula burzy', g: 'f', mdl: 'o_kula', dmg: 3, c: 'caster' },
  { s: 'tarcza', n: 'Kołczan', g: 'm', mdl: 'q_skora', dmg: 2, hp: 6, c: 'lotr' }, { s: 'tarcza', n: 'Kołczan cienia', g: 'm', mdl: 'q_cien', dmg: 3, c: 'lotr' },
  { s: 'bron', n: 'Miecz', g: 'm', mdl: 'sword_1handed', dmg: 9, spd: 1, c: 'paladyn' },
  { s: 'bron', n: 'Topór', g: 'm', mdl: 'axe_1handed', dmg: 11, spd: 0.88, c: 'paladyn' },
  { s: 'bron', n: 'Sztylet', g: 'm', mdl: 'dagger', dmg: 7, spd: 1.28, c: 'paladyn' },
  { s: 'bron', n: 'Kościane ostrze', g: 'n', mdl: 'Skeleton_Blade', dmg: 10, spd: 0.95, c: 'paladyn' },
  { s: 'bron', n: 'Wielki miecz', g: 'm', mdl: 'sword_2handed', dmg: 13, spd: 0.8, c: 'paladyn' },
  { s: 'bron', n: 'Królewska klinga', g: 'f', mdl: 'sword_2handed_color', dmg: 12, spd: 0.86, c: 'paladyn' },
  { s: 'bron', n: 'Wielki topór', g: 'm', mdl: 'axe_2handed', dmg: 15, spd: 0.72, c: 'paladyn' },
  { s: 'bron', n: 'Rdzawy tasak', g: 'm', mdl: 'Skeleton_Axe', dmg: 12, spd: 0.84, c: 'paladyn' },
  { s: 'bron', n: 'Szabla', g: 'f', mdl: 'w_ksiezyc', dmg: 9, spd: 1.1, c: 'paladyn' },
  { s: 'bron', n: 'Kosa', g: 'f', mdl: 'w_kosa', dmg: 14, spd: 0.78, c: 'paladyn' },
  { s: 'bron', n: 'Młot bojowy', g: 'm', mdl: 'w_mlot', dmg: 16, spd: 0.7, c: 'paladyn' },
  { s: 'bron', n: 'Lodowe ostrze', g: 'n', mdl: 'w_lod', dmg: 10, spd: 1, c: 'paladyn' },
  { s: 'bron', n: 'Halabarda', g: 'f', mdl: 'w_halabarda', dmg: 14, spd: 0.8, c: 'paladyn' },
  { s: 'bron', n: 'Buzdygan', g: 'm', mdl: 'w_buzdygan', dmg: 11, spd: 0.92, c: 'paladyn' },
  { s: 'bron', n: 'Flamberg', g: 'm', mdl: 'w_plomien', dmg: 12, spd: 0.88, c: 'paladyn' },
  { s: 'bron', n: 'Klinga zmierzchu', g: 'f', mdl: 'w_zmierzch', dmg: 8, spd: 1.22, c: 'paladyn' },
  { s: 'tarcza', n: 'Smocza tarcza', g: 'f', mdl: 't_smok', armor: 9, c: 'paladyn' },
  { s: 'tarcza', n: 'Lodowa tarcza', g: 'f', mdl: 't_lod', armor: 7, hp: 8, c: 'paladyn' },
  { s: 'tarcza', n: 'Tarcza z czaszką', g: 'f', mdl: 't_czaszka', armor: 8, c: 'paladyn' },
  { s: 'tarcza', n: 'Tarcza dębu', g: 'f', mdl: 't_drzewo', armor: 6, hp: 12, c: 'paladyn' },
  { s: 'helm', n: 'Rogaty hełm', g: 'm', mdl: 'h_rogi', armor: 5, hp: 8 }, { s: 'helm', n: 'Skrzydlaty hełm', g: 'm', mdl: 'h_skrzydla', armor: 4, hp: 13 }, { s: 'helm', n: 'Smocza maska', g: 'f', mdl: 'h_smok', armor: 7, hp: 5 },
  { s: 'zbroja', n: 'Smoczy pancerz', g: 'm', mdl: 'a_smok', armor: 11, hp: 14 }, { s: 'zbroja', n: 'Kościany pancerz', g: 'm', mdl: 'a_kosc', armor: 8, hp: 20 }, { s: 'zbroja', n: 'Lodowy pancerz', g: 'm', mdl: 'a_lod', armor: 10, hp: 14 },
  { s: 'tarcza', n: 'Okrągła tarcza', g: 'f', mdl: 'shield_round', armor: 6, c: 'paladyn' },
  { s: 'tarcza', n: 'Tarcza straży', g: 'f', mdl: 'shield_square', armor: 8, c: 'paladyn' },
  { s: 'tarcza', n: 'Kolczasta tarcza', g: 'f', mdl: 'shield_spikes', armor: 7, c: 'paladyn' },
  { s: 'tarcza', n: 'Tarcza herbowa', g: 'f', mdl: 'shield_badge_color', armor: 9, c: 'paladyn' },
  { s: 'tarcza', n: 'Trumienna tarcza', g: 'f', mdl: 'Skeleton_Shield_Large_A', armor: 10, c: 'paladyn' },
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
  { s: 'bron', n: 'Serce Wulkanu', mdl: 'l_ogien', fx: 'burn' }, { s: 'bron', n: 'Szept Księżyca', mdl: 'l_ksiezyc', fx: 'nova' }, { s: 'bron', n: 'Gałąź Pramatki', mdl: 'l_zycie', fx: 'heal' }, { s: 'bron', n: 'Berło Tysiąca Dusz', mdl: 'l_czaszka', fx: 'heal' }, { s: 'bron', n: 'Gniew Nieba', mdl: 'l_burza', fx: 'frost' },
  { s: 'bron', n: 'Pieśń Elfów', mdl: 'b_elf', fx: 'swift' }, { s: 'bron', n: 'Oddech Vharos', mdl: 'b_smok', fx: 'burn' }, { s: 'bron', n: 'Zimowy Świt', mdl: 'b_lod', fx: 'frost' }, { s: 'bron', n: 'Ostatni Cień', mdl: 'b_cien', fx: 'nova' },
  { s: 'tarcza', n: 'Kodeks Popiołów', mdl: 'o_ogien', fx: 'burn' }, { s: 'tarcza', n: 'Księga Pierwszego Oddechu', mdl: 'o_zycie', fx: 'heal' }, { s: 'tarcza', n: 'Nekronomikon Agarotu', mdl: 'o_dusze', fx: 'nova' }, { s: 'tarcza', n: 'Kołczan Bez Dna', mdl: 'q_cien', fx: 'swift' },
  { s: 'bron', n: 'Świt Agarotu', mdl: 'swit', b: 'sword_1handed', fx: 'nova' }, { s: 'bron', n: 'Kieł Vharos', mdl: 'kiel', b: 'dagger', fx: 'burn' },
  { s: 'bron', n: 'Gniew Praojca', mdl: 'gniew', b: 'axe_2handed', fx: 'nova' }, { s: 'bron', n: 'Ostatnia Przysięga', mdl: 'przysiega', b: 'sword_2handed_color', fx: 'heal' },
  { s: 'tarcza', n: 'Egida Pierwszego Króla', mdl: 'egida', b: 'shield_badge_color', fx: 'thorns' }, { s: 'tarcza', n: 'Wieko Grabarza', mdl: 'Skeleton_Shield_Large_A', fx: 'heal' },
  { s: 'bron', n: 'Żniwiarz Dusz', mdl: 'w_kosa', fx: 'heal' }, { s: 'bron', n: 'Młot Pierwszego Świtu', mdl: 'w_mlot', fx: 'nova' }, { s: 'bron', n: 'Oddech Zimy', mdl: 'w_lod', fx: 'frost' }, { s: 'bron', n: 'Język Ognia', mdl: 'w_plomien', fx: 'burn' }, { s: 'bron', n: 'Ostrze Zmierzchu', mdl: 'w_zmierzch', fx: 'heal' }, { s: 'bron', n: 'Sierp Księżyca', mdl: 'w_ksiezyc', fx: 'nova' },
  { s: 'tarcza', n: 'Paszcza Vharos', mdl: 't_smok', fx: 'thorns' }, { s: 'tarcza', n: 'Serce Zimy', mdl: 't_lod', fx: 'frost' }, { s: 'helm', n: 'Oblicze Świtu', mdl: 'h_slonce', fx: 'nova' }, { s: 'helm', n: 'Czerep Smoka', mdl: 'h_smok', fx: 'burn' }, { s: 'helm', n: 'Skrzydła Posłańca', mdl: 'h_skrzydla', fx: 'swift' }, { s: 'zbroja', n: 'Pancerz Króla Słońca', mdl: 'a_slonce', fx: 'nova' }, { s: 'zbroja', n: 'Żebra Olbrzyma', mdl: 'a_kosc', fx: 'heal' }, { s: 'zbroja', n: 'Wieczny Lód', mdl: 'a_lod', fx: 'frost' },
  { s: 'helm', n: 'Korona Cichego Lasu', mdl: 'h_korona', fx: 'heal' }, { s: 'zbroja', n: 'Łuska Smoczycy', mdl: 'a_smok', fx: 'thorns' }, { s: 'buty', n: 'Kroki Wędrowca', fx: 'swift' }, { s: 'pierscien', n: 'Oko Okumena', fx: 'burn' },
];
export const FX = { nova: 'Ciosy czasem wywołują falę światła', burn: 'Trafieni wrogowie płoną', heal: 'Zabicie wroga leczy 5% życia', frost: 'Ciosy czasem zamrażają wroga na sekundę', thorns: 'Odbija 40% otrzymanych obrażeń', swift: '+15% szybkości ruchu' };

