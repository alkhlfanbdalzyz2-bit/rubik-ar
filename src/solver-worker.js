import Cube from "cubejs";
let ready = false;
self.onmessage = (e) => {
  const { facelets } = e.data;
  try {
    if (!ready) { Cube.initSolver(); ready = true; }
    const c = Cube.fromString(facelets);
    const sol = c.isSolved() ? "" : c.solve(22);
    self.postMessage({ ok: true, solution: sol });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message || err) });
  }
};
