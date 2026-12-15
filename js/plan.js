// 13-Wochen-Plan nach Dree's Kalender (Trainingsblöcke 1–3).
// Ein Tag ist eine Liste von Einheiten; eine Einheit ist eine Liste von Workouts
// (z. B. Brust & Rücken + Ab Ripper X). "rest" = Pause oder X Stretch.

const CB = ['chestBack', 'abRipper'], SA = ['shouldersArms', 'abRipper'], LB = ['legsBack', 'abRipper'];
const CST = ['chestShoulTri', 'abRipper'], BB = ['backBiceps', 'abRipper'];
const P = ['plyo'], Y = ['yoga'], K = ['kenpo'], CS = ['coreSyn'], X = ['xStretch'], C = ['cardio'];
const R = 'rest';
const am = (w) => ({ when: 'Morgens', w }), pm = (w) => ({ when: 'Abends', w });

const CLASSIC = {
  b1: [[CB], [P], [SA], [Y], [LB], [K], R],
  b2: [[CST], [P], [BB], [Y], [LB], [K], R],
  rec: [[Y], [CS], [K], [X], [CS], [Y], R],
};
const LEAN = {
  b1: [[CS], [C], [SA], [Y], [LB], [K], R],
  b2: [[CS], [C], [CST], [Y], [LB], [K], R],
  b3a: [[CB], [C], [SA], [Y], [CS], [K], R],
  b3b: [[CST], [C], [BB], [Y], [CS], [K], R],
  rec: [[Y], [CS], [K], [X], [C], [Y], R],
};
const DOUBLES = {
  b2: [[am(C), pm(CST)], [P], [am(C), pm(BB)], [Y], [am(C), pm(LB)], [K], R],
  b3a: [[am(C), pm(CB)], [am(C), pm(P)], [SA], [am(C), pm(Y)], [am(C), pm(LB)], [K], R],
  b3b: [[am(C), pm(CST)], [am(C), pm(P)], [BB], [am(C), pm(Y)], [am(C), pm(LB)], [K], R],
};

export const VARIANTS = {
  classic: { label: 'Classic', weeks: [
    CLASSIC.b1, CLASSIC.b1, CLASSIC.b1, CLASSIC.rec,
    CLASSIC.b2, CLASSIC.b2, CLASSIC.b2, CLASSIC.rec,
    CLASSIC.b1, CLASSIC.b2, CLASSIC.b1, CLASSIC.b2, CLASSIC.rec] },
  doubles: { label: 'Doubles', weeks: [
    CLASSIC.b1, CLASSIC.b1, CLASSIC.b1, CLASSIC.rec,
    DOUBLES.b2, DOUBLES.b2, DOUBLES.b2, CLASSIC.rec,
    DOUBLES.b3a, DOUBLES.b3b, DOUBLES.b3a, DOUBLES.b3b, CLASSIC.rec] },
  lean: { label: 'Lean', weeks: [
    LEAN.b1, LEAN.b1, LEAN.b1, LEAN.rec,
    LEAN.b2, LEAN.b2, LEAN.b2, LEAN.rec,
    LEAN.b3a, LEAN.b3b, LEAN.b3a, LEAN.b3b, LEAN.rec] },
};

export const TOTAL_DAYS = 91; // 13 Wochen × 7 Tage

export function phaseInfo(week) {
  const block = week <= 4 ? 1 : week <= 8 ? 2 : 3;
  const recovery = week === 4 || week === 8 || week === 13;
  return { block, phase: recovery ? 'Erholungswoche' : 'Aufbau- und Meisterphase' };
}

// Liefert für Tag 1..91 die Einheiten als [{when, w:[workoutIds]}] oder {rest:true}.
export function dayPlan(variant, day) {
  const v = VARIANTS[variant] || VARIANTS.classic;
  const week = Math.ceil(day / 7);
  const dow = (day - 1) % 7;
  const entry = v.weeks[week - 1][dow];
  if (entry === R) return { week, dow: dow + 1, rest: true, sessions: [] };
  const sessions = entry.map((e) => (Array.isArray(e) ? { when: null, w: e } : e));
  return { week, dow: dow + 1, rest: false, sessions };
}
