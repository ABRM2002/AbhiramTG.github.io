// attack-matrix.js: keyboard movement in the ATT&CK swimlanes.
// One tab stop; Left/Right move within a tactic row, Up/Down between rows, Home/End jump.
export function initAttackMatrix() {
  const swim = document.querySelector(".swim");
  if (!swim) return;
  const rows = [...swim.querySelectorAll(".swim-row")].map((r) => [...r.querySelectorAll(".tq")]);
  const all = rows.flat();
  all.forEach((p, i) => p.setAttribute("tabindex", i === 0 ? "0" : "-1"));
  const go = (to) => {
    all.forEach((p) => p.setAttribute("tabindex", p === to ? "0" : "-1"));
    to.focus();
  };
  swim.addEventListener("focusin", (e) => { if (all.includes(e.target)) all.forEach((p) => p.setAttribute("tabindex", p === e.target ? "0" : "-1")); });
  swim.addEventListener("keydown", (e) => {
    const r = rows.findIndex((row) => row.includes(document.activeElement));
    if (r < 0) return;
    const c = rows[r].indexOf(document.activeElement);
    let to = null;
    if (e.key === "ArrowRight") to = rows[r][c + 1];
    else if (e.key === "ArrowLeft") to = rows[r][c - 1];
    else if (e.key === "ArrowDown" && rows[r + 1]) to = rows[r + 1][Math.min(c, rows[r + 1].length - 1)];
    else if (e.key === "ArrowUp" && rows[r - 1]) to = rows[r - 1][Math.min(c, rows[r - 1].length - 1)];
    else if (e.key === "Home") to = all[0];
    else if (e.key === "End") to = all[all.length - 1];
    else return;
    e.preventDefault();
    if (to) go(to);
  });
}
