/* M2 2027 : règles du classement (fichier séparé pour pouvoir le tester avec tests.html). */
(function (root) {
"use strict";

// « UP » gagnés dans une victoire : 4&3 → 4, 2 up → 2, AS → 0
function upOf(score) {
  const m = String(score || "").trim().match(/^(\d{1,2})\s*(?:&|up\b)/i);
  return m ? Number(m[1]) : 0;
}

// players : [{ id, name }] ; matches : [{ id, a, b, w: "a" | "b" | "h", s, n }]
// Départage : points, confrontation directe, nombre de victoires, total des UP gagnés dans les victoires.
function compute(players, matches) {
  const T = players.map(p => ({ id: p.id, name: p.name, p: 0, w: 0, h: 0, l: 0, pts: 0, up: 0, opp: {} }));
  const by = {}; T.forEach(s => by[s.id] = s);
  for (const m of matches) {
    const A = by[m.a], B = by[m.b]; if (!A || !B) continue;
    const u = m.n / 9;
    const pa = m.w === "h" ? u / 2 : m.w === "a" ? u : 0, pb = m.w === "h" ? u / 2 : m.w === "b" ? u : 0;
    const ta = m.w === "h" ? "h" : m.w === "a" ? "w" : "l", tb = m.w === "h" ? "h" : m.w === "b" ? "w" : "l";
    [[A, m.b, pa, ta], [B, m.a, pb, tb]].forEach(([s, o, pp, t]) => {
      s.p++; s[t]++; s.pts += pp; if (t === "w") s.up += upOf(m.s);
      (s.opp[o] = s.opp[o] || []).push({ t, pts: pp, units: u, m });
    });
  }
  const groups = {}; T.forEach(s => (groups[s.pts] = groups[s.pts] || []).push(s));
  Object.values(groups).forEach(g => {
    const ids = new Set(g.map(s => s.id));
    g.forEach(s => { s.h2h = 0; for (const o in s.opp) if (ids.has(o)) s.opp[o].forEach(x => s.h2h += x.pts); });
  });
  const ranked = T.slice().sort((a, b) => b.pts - a.pts || b.h2h - a.h2h || b.w - a.w || b.up - a.up || a.name.localeCompare(b.name, "fr"));
  let rk = 0;
  ranked.forEach((s, k) => {
    const q = ranked[k - 1];
    if (k === 0 || s.pts !== q.pts || s.h2h !== q.h2h || s.w !== q.w || s.up !== q.up) rk = k + 1;
    s.rank = rk;
  });
  return { T, by, ranked };
}

// Match en direct : holes = 18 cases, "a" (trou gagné par A), "b", "h" (partagé) ou "" (pas encore joué).
// On lit les trous dans l'ordre et on s'arrête au premier trou vide ou dès que le match est décidé.
// Renvoie : played (trous comptés), diff (> 0 : A mène), left (trous restants), done (match fini),
// dormie, result { w: "a" | "b" | "h", s: "3&2" | "2 up" | "AS" } quand done, extra (trous saisis après la fin).
function liveState(holes) {
  const H = Array.isArray(holes) ? holes : [];
  let played = 0, diff = 0, done = false;
  for (let i = 0; i < 18; i++) {
    const v = H[i];
    if (v !== "a" && v !== "b" && v !== "h") break;
    played++; if (v === "a") diff++; else if (v === "b") diff--;
    if (Math.abs(diff) > 18 - played) { done = true; break; }
  }
  const left = 18 - played;
  if (played === 18) done = true;
  let extra = 0; for (let i = played; i < 18; i++) if (H[i] === "a" || H[i] === "b" || H[i] === "h") extra++;
  let result = null;
  if (done) {
    if (diff === 0) result = { w: "h", s: "AS" };
    else result = { w: diff > 0 ? "a" : "b", s: left ? Math.abs(diff) + "&" + left : Math.abs(diff) + " up" };
  }
  return { played, diff, left, done, dormie: !done && diff !== 0 && Math.abs(diff) === left, result, extra };
}

// Texte de l'état : « Denis 2 up après 12 », « AS après 5 », « Denis gagne 3&2 ».
function liveLabel(st, nameA, nameB) {
  if (!st.played) return "Pas encore commencé";
  if (st.done) return st.result.w === "h" ? "Égalité (AS)" : (st.result.w === "a" ? nameA : nameB) + " gagne " + st.result.s;
  if (!st.diff) return "AS après " + st.played;
  return (st.diff > 0 ? nameA : nameB) + " " + Math.abs(st.diff) + " up après " + st.played + (st.dormie ? " (dormie)" : "");
}

root.M2Logic = { upOf, compute, liveState, liveLabel };
})(typeof window !== "undefined" ? window : globalThis);
