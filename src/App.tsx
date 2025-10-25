import React, { useEffect, useMemo, useRef, useState } from "react";
import { ThemeToggle } from "./components/ThemeToggle";

/**
 * Skate Drop & Turn G-Force Playground (Animated, Centered, Scales with Radius, With Pre-drop & Runway)
 * -------------------------------------------------
 * Full UI: sliders, speed toggle, energy loss panel, last run, history, formulas.
 * Animated path now includes a straight vertical pre-drop before the arc and a straight horizontal
 * runway after the arc. The whole composition scales with radius and auto-fits the view.
 */

const g = 9.81; // m/s^2

function clamp(n: number, a: number, b: number) { return Math.max(a, Math.min(n, b)); }
function mphToMs(mph: number) { return mph * 0.44704; }
function msToMph(ms: number) { return ms / 0.44704; }

export default function GFPlayground() {
  const [height, setHeight] = useState(70); // m
  const [radius, setRadius] = useState(33); // m
  const [angleDeg, setAngleDeg] = useState(90); // deg

  // Straight segments before/after the arc
  const [preDropM, setPreDropM] = useState(3); // meters of vertical before arc start (can be overridden by h)
  const [runwayM, setRunwayM] = useState(5);   // meters of horizontal after arc end
  const [useHeightForPre, setUseHeightForPre] = useState(true); // when true, pre-drop = h

  // Optional actual speed (losses)
  const [useActualSpeed, setUseActualSpeed] = useState(false);
  const [speedUnit, setSpeedUnit] = useState<"mps" | "mph">("mph");
  const [speedVal, setSpeedVal] = useState(65);

  type Run = { ts: number; height: number; radius: number; angleDeg: number; v: number; vIdeal: number; n: number; arcTime: number; lossFrac: number };
  const [history, setHistory] = useState<Run[]>([]);

  const vIdeal = useMemo(() => Math.sqrt(Math.max(0, 2 * g * height)), [height]);
  const vUsed = useMemo(() => {
    if (!useActualSpeed) return vIdeal;
    const vIn = speedUnit === "mph" ? mphToMs(speedVal) : speedVal;
    return Math.max(0, vIn);
  }, [useActualSpeed, speedUnit, speedVal, vIdeal]);
  const angleRad = useMemo(() => (angleDeg * Math.PI) / 180, [angleDeg]);
  const nLoad = useMemo(() => (radius > 0 ? (vUsed * vUsed) / (radius * g) : 0), [radius, vUsed]);
  const arcTime = useMemo(() => (vUsed > 0 ? (radius * angleRad) / vUsed : 0), [radius, angleRad, vUsed]);

  // Pre-drop timing with gravity from rest: s = 1/2 g t^2 ⇒ t = sqrt(2 s / g)
  const preDropUsedM = useHeightForPre ? height : preDropM;
  const tPre = useMemo(() => (preDropUsedM > 0 ? Math.sqrt((2 * preDropUsedM) / g) : 0), [preDropUsedM]);
  const tRun = useMemo(() => (vUsed > 0 ? runwayM / vUsed : 0), [runwayM, vUsed]);
  const totalTime = tPre + arcTime + tRun;
  const lossFrac = useMemo(() => {
    if (!useActualSpeed || height <= 0) return 0;
    const denom = 2 * g * height;
    return clamp(1 - (vUsed * vUsed) / denom, 0, 1);
  }, [useActualSpeed, vUsed, height]);

  const [simKey, setSimKey] = useState(0); // restart animation on each run
  const handleRun = () => {
    setHistory(h => [{ ts: Date.now(), height, radius, angleDeg, v: vUsed, vIdeal, n: nLoad, arcTime, lossFrac }, ...h].slice(0,20));
    setSimKey(k => k + 1);
  };

  const last = history[0];

  return (
    <div className="min-h-screen w-full theme-bg-primary theme-text-primary">
      {/* Toolbar at the top */}
      <div className="theme-bg-secondary border-b theme-border-primary px-4 py-2">
        <div className="mx-auto max-w-5xl flex justify-end">
          <ThemeToggle />
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Skate Drop & Turn G-Force Playground</h1>
          <p className="mt-2 theme-text-secondary">Tweak the parameters, then hit <b>Run</b>. The animation includes a <b>vertical pre-drop</b>, a <b>concave arc</b>, and a <b>horizontal runway</b>. The whole composition scales with radius and stays centered.</p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Controls */}
          <div className="theme-card p-5">
            <h2 className="mb-3 text-lg font-semibold theme-text-primary">Inputs</h2>

            {/* Height */}
            <label className="mb-2 block text-sm font-medium theme-text-primary">Drop height h (m)</label>
            <div className="flex items-center gap-3">
              <input type="range" min={1} max={200} step={1} value={height} onChange={e=>setHeight(parseFloat((e.target as HTMLInputElement).value))} className="w-full" />
              <input type="number" value={height} onChange={e=>setHeight(+e.target.value)} className="theme-input w-28" />
            </div>

            {/* Radius */}
            <label className="mt-4 mb-2 block text-sm font-medium theme-text-primary">Turn radius r (m)</label>
            <div className="flex items-center gap-3">
              <input type="range" min={1} max={120} step={0.5} value={radius} onChange={e=>setRadius(parseFloat((e.target as HTMLInputElement).value))} className="w-full" />
              <input type="number" value={radius} step={0.1} min={0.1} onChange={e=>setRadius(+e.target.value)} className="theme-input w-28" />
            </div>

            {/* Angle */}
            <label className="mt-4 mb-2 block text-sm font-medium theme-text-primary">Arc angle θ (degrees)</label>
            <div className="flex items-center gap-3">
              <input type="range" min={5} max={180} step={5} value={angleDeg} onChange={e=>setAngleDeg(parseFloat((e.target as HTMLInputElement).value))} className="w-full" />
              <input type="number" value={angleDeg} min={0} max={360} onChange={e=>setAngleDeg(+e.target.value)} className="theme-input w-28" />
            </div>

            {/* Straight segments */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-2 block text-sm font-medium theme-text-primary">Pre-drop (m)</label>
                <input
                  type="number"
                  value={useHeightForPre ? height : preDropM}
                  min={0}
                  step={0.5}
                  disabled={useHeightForPre}
                  onChange={e=>setPreDropM(+e.target.value)}
                  className="theme-input w-full disabled:theme-bg-tertiary"
                />
                <label className="mt-2 inline-flex items-center gap-2 text-sm theme-text-primary">
                  <input type="checkbox" checked={useHeightForPre} onChange={(e)=>setUseHeightForPre(e.target.checked)} />
                  Use drop height h for pre-drop
                </label>
              </div>

              {/* Runway: slider + number */}
              <div>
                <label className="mb-2 block text-sm font-medium theme-text-primary">Runway (m)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={0.5}
                    value={runwayM}
                    onChange={e=>setRunwayM(parseFloat((e.target as HTMLInputElement).value))}
                    className="w-full"
                  />
                  <input
                    type="number"
                    value={runwayM}
                    min={0}
                    step={0.5}
                    onChange={e=>setRunwayM(+e.target.value)}
                    className="theme-input w-24"
                  />
                </div>
              </div>
            </div>

            {/* Actual speed toggle */}
            <div className="mt-6 flex items-center justify-between rounded-xl theme-border-primary theme-bg-tertiary p-3">
              <div>
                <div className="text-sm font-medium theme-text-primary">Use actual peak speed (includes losses)</div>
                <div className="text-xs theme-text-secondary">If off, simulation uses v = √(2 g h).</div>
              </div>
              <label className="inline-flex cursor-pointer items-center">
                <input type="checkbox" className="peer sr-only" checked={useActualSpeed} onChange={e=>setUseActualSpeed(e.target.checked)} />
                <div className="relative h-6 w-11 rounded-full bg-slate-300 peer-checked:theme-text-accent after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            {useActualSpeed && (
              <div className="mt-3 grid grid-cols-3 items-end gap-3">
                <div className="col-span-2">
                  <label className="mb-2 block text-sm font-medium theme-text-primary">Peak speed</label>
                  <input type="number" value={speedVal} min={0} step={0.1} onChange={e=>setSpeedVal(+e.target.value)} className="theme-input w-full" />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium theme-text-primary">Units</label>
                  <select value={speedUnit} onChange={e=>setSpeedUnit(e.target.value as any)} className="theme-input w-full">
                    <option value="mph">mph</option>
                    <option value="mps">m/s</option>
                  </select>
                </div>
              </div>
            )}

            <button onClick={handleRun} className="theme-btn-primary mt-6 w-full">Run</button>
          </div>

          {/* Outputs */}
          <div className="theme-card p-5">
            <h2 className="mb-3 text-lg font-semibold theme-text-primary">Outputs</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Stat label="Ideal speed (no losses)" value={`${vIdeal.toFixed(2)} m/s (${msToMph(vIdeal).toFixed(1)} mph)`} />
              <Stat label="Speed used in turn" value={`${vUsed.toFixed(2)} m/s (${msToMph(vUsed).toFixed(1)} mph)`} />
              <Stat label="Peak load n = a_c/g" value={`${nLoad.toFixed(2)} g`} highlight />
              <Stat label="Arc time" value={`${arcTime.toFixed(3)} s`} />
              <Stat label="Pre-drop time (free fall)" value={`${tPre.toFixed(3)} s`} />
              <Stat label="Runway time" value={`${tRun.toFixed(3)} s`} />
              <Stat label="Total time (drop+arc+runway)" value={`${totalTime.toFixed(3)} s`} highlight />
            </div>

            {useActualSpeed && (
              <div className="mt-4 rounded-xl theme-bg-tertiary p-4 text-sm">
                <div className="font-medium theme-text-primary">Energy loss estimate (vs. ideal free fall):</div>
                <ul className="mt-2 list-disc pl-5 theme-text-secondary">
                  <li>Loss fraction ≈ <span className="font-semibold">{(lossFrac * 100).toFixed(1)}%</span></li>
                  <li>Effective height converted to speed ≈ {((1 - lossFrac) * height).toFixed(1)} m (out of {height} m)</li>
                  <li>"Lost" height equivalent ≈ {(lossFrac * height).toFixed(1)} m</li>
                </ul>
              </div>
            )}

            {last && (
              <div className="mt-4 rounded-2xl theme-border-accent theme-bg-accent p-4">
                <div className="text-sm uppercase tracking-wide theme-text-accent">Last run summary</div>
                <div className="mt-2 grid grid-cols-1 gap-2 theme-text-primary md:grid-cols-2">
                  <div>h = <b>{last.height.toFixed(1)}</b> m, r = <b>{last.radius.toFixed(1)}</b> m, θ = <b>{last.angleDeg.toFixed(0)}°</b></div>
                  <div>v_used = <b>{last.v.toFixed(2)}</b> m/s ({msToMph(last.v).toFixed(1)} mph)</div>
                  <div>Peak g = <b className="theme-text-accent">{last.n.toFixed(2)} g</b></div>
                  <div>Arc time = <b>{last.arcTime.toFixed(3)}</b> s</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Animation + Notes */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="theme-card p-5">
            <h2 className="mb-3 text-lg font-semibold theme-text-primary">Animated Arc View</h2>
            <SimView key={simKey} r={radius} theta={angleRad} v={vUsed} n={nLoad} arcTime={arcTime} preDropM={preDropUsedM} runwayM={runwayM} />
          </div>

          <div className="theme-card p-5">
            <h2 className="mb-3 text-lg font-semibold theme-text-primary">How the animation works</h2>
            <ol className="list-decimal pl-5 theme-text-secondary space-y-1 text-sm">
              <li>Path: vertical pre-drop → concave circular arc of radius <code>r</code> and angle <code>θ</code> → horizontal runway.</li>
              <li>Pre-drop time from rest: <code>t<sub>pre</sub> = √(2·L<sub>pre</sub>/g)</code>.</li>
              <li>Arc time: <code>t<sub>arc</sub> = r·θ / v</code> (θ in radians).</li>
              <li>Runway time: <code>t<sub>run</sub> = L<sub>run</sub> / v</code>.</li>
              <li>Total: <code>t<sub>total</sub> = t<sub>pre</sub> + t<sub>arc</sub> + t<sub>run</sub></code>.</li>
            </ol>
            <p className="mt-3 text-xs theme-text-muted">Press <b>Run</b> after changing inputs to restart the animation and log a new result.</p>
          </div>
        </div>

        {/* History */}
        <div className="mt-8 theme-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="mb-3 text-lg font-semibold theme-text-primary">Run History</h2>
            <button className="theme-btn-secondary" onClick={()=>setHistory([])}>Clear</button>
          </div>
          {history.length === 0 ? (
            <p className="theme-text-secondary">No runs yet. Adjust inputs and press <b>Run</b>.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b theme-border-primary theme-bg-tertiary">
                    <th className="p-2 theme-text-primary">Time</th>
                    <th className="p-2 theme-text-primary">h (m)</th>
                    <th className="p-2 theme-text-primary">r (m)</th>
                    <th className="p-2 theme-text-primary">θ (°)</th>
                    <th className="p-2 theme-text-primary">v_used (m/s)</th>
                    <th className="p-2 theme-text-primary">n (g)</th>
                    <th className="p-2 theme-text-primary">arc time (s)</th>
                    <th className="p-2 theme-text-primary">loss %</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((run, i) => (
                    <tr key={run.ts} className={`border-b theme-border-primary ${i===0?"theme-bg-accent/30":""}`}>
                      <td className="p-2 theme-text-primary">{new Date(run.ts).toLocaleTimeString()}</td>
                      <td className="p-2 theme-text-primary">{run.height.toFixed(1)}</td>
                      <td className="p-2 theme-text-primary">{run.radius.toFixed(1)}</td>
                      <td className="p-2 theme-text-primary">{run.angleDeg.toFixed(0)}</td>
                      <td className="p-2 theme-text-primary">{run.v.toFixed(2)}</td>
                      <td className="p-2 font-semibold theme-text-primary">{run.n.toFixed(2)}</td>
                      <td className="p-2 theme-text-primary">{run.arcTime.toFixed(3)}</td>
                      <td className="p-2 theme-text-primary">{(run.lossFrac*100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Help / formulas */}
        <div className="mt-8 theme-card p-5">
          <h2 className="mb-3 text-lg font-semibold theme-text-primary">Formulas</h2>
          <ul className="list-disc space-y-1 pl-5 theme-text-secondary">
            <li>Ideal free-fall speed: <code>v = √(2 g h)</code></li>
            <li>Peak load: <code>n = a_c/g = v² / (r g)</code></li>
            <li>Arc time: <code>t = (r · θ) / v</code> with θ in radians</li>
            <li>Energy loss fraction (if using actual v): <code>1 − v² / (2 g h)</code></li>
          </ul>
          <p className="mt-3 text-sm theme-text-secondary">Assumes constant-radius arc and near-constant speed through the turn. Real ramps use clothoid transitions; this is a first-order estimate.</p>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={highlight ? "theme-stat-highlight" : "theme-stat-normal"}>
      <div className="text-xs uppercase tracking-wide theme-text-muted">{label}</div>
      <div className={`mt-1 text-lg font-semibold ${highlight ? "theme-text-accent" : "theme-text-primary"}`}>{value}</div>
    </div>
  );
}

function SimView(
  {
    r, theta, v, n, arcTime,
    preDropM = 0, runwayM = 0
  }: {
    r: number; theta: number; v: number; n: number; arcTime: number;
    preDropM?: number; runwayM?: number;
  }
) {
  // Animate: full vertical pre-drop → concave arc (top-left → bottom-right) → horizontal runway
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const pathLenRef = useRef(0);

  const padding = 32;
  const vw = 600, vh = 400;
  const EPS = 1e-6;

  const th = clamp(theta || 0, 0.001, Math.PI);
  const Rm = Math.max(0.001, r || 0);
  const preM = Math.max(0, preDropM || 0);
  const runM = Math.max(0, runwayM || 0);

  // Visual reserves
  const desiredPxPerM = 5;
  const visPreM = Math.max(preM, 3);
  const visRunM = Math.max(runM, 3);

  // BBox in meters for fit (rotated concave quarter)
  const arcWidthM  = Rm * Math.sin(th);
  const arcHeightM = Rm * (1 - Math.cos(th));

  const compWidthM  = arcWidthM + visRunM;
  const compHeightM = visPreM + arcHeightM;

  const fitPxPerM = Math.min(
    (vw - 2*padding) / Math.max(0.001, compWidthM),
    (vh - 2*padding) / Math.max(0.001, compHeightM)
  );
  const S = Math.min(desiredPxPerM, fitPxPerM);

  // Pixels
  const Rpx  = Rm  * S;
  const prePx = preM * S;
  const runPx = runM * S;

  const arcWidthPx  = Rpx * Math.sin(th);
  const arcHeightPx = Rpx * (1 - Math.cos(th));

  const compWidthPx  = arcWidthPx + runPx;
  const compHeightPx = prePx + arcHeightPx;

  const bx = padding + (vw - 2*padding - compWidthPx) / 2; // comp top-left
  const by = padding + (vh - 2*padding - compHeightPx) / 2;

  // Arc bbox top-left sits just below pre-drop
  const arcBx = bx;
  const arcBy = by + prePx;

  // Circle center so that the TOP of the circle is at (arcBx, arcBy)
  // Top point = (cx, cy - R) = (arcBx, arcBy)  ⇒  cx = arcBx,  cy = arcBy + R
  const cx = arcBx;
  const cy = arcBy + Rpx;

  // Angles: start at top (-π/2), sweep +θ toward bottom-right
  const startAngle = -Math.PI / 2;        // top (right under the pre-drop)
  const endAngle   = startAngle + th;     // toward bottom-right

  // Helpers
  const xAt = (ang: number) => cx + Rpx * Math.cos(ang);
  const yAt = (ang: number) => cy + Rpx * Math.sin(ang);

  // Start of arc (also bottom of pre-drop)
  const startX = xAt(startAngle);
  const startY = yAt(startAngle);

  // End of arc
  const endX = xAt(endAngle);
  const endY = yAt(endAngle);

  // SVG arc flags (θ ≤ 180° → largeArc=0). SweepFlag=0 to cave inward (concave)
  const largeArc = th > Math.PI - EPS ? 1 : 0;
  let sweepFlag: 0 | 1 = 0;

  // ---- timing ----
  const tPre = preM > EPS ? Math.sqrt((2 * preM) / g) : 0;
  const tArc = arcTime || 0;
  const v_mps = Math.max(0, v || 0);
  const tRun = v_mps > EPS ? runM / v_mps : 0;
  const tTotal = tPre + tArc + tRun;

  // Compute SVG arc length whenever geometry changes
  useEffect(() => {
    if (pathRef.current) {
      try { pathLenRef.current = pathRef.current.getTotalLength(); } catch {}
    }
  }, [Rpx, startX, startY, endX, endY, sweepFlag, largeArc]);

  // RAF animation
  useEffect(() => {
    if (!playing) return;
    tRef.current = 0;
    let prev = performance.now();

    const step = (now: number) => {
      const dt = (now - prev) / 1000;
      prev = now;
      const next = Math.min(tRef.current + dt, tTotal);
      tRef.current = next;
      setT(next);
      if (next >= tTotal - EPS) { setPlaying(false); return; }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); rafRef.current = null; };
  }, [playing, tTotal]);

  // Reset on input change
  useEffect(() => {
    setT(0);
    tRef.current = 0;
    setPlaying(true);
  }, [r, theta, v, arcTime, preDropM, runwayM]);

  // ---- dot position by segment ----
  // start of drop is (startX, startY - prePx)
  let dotX = startX, dotY = startY - prePx;

  if (tTotal > EPS) {
    if (t <= tPre + EPS && tPre > EPS) {
      // Pre-drop (vertical) — free fall easing
      const f = clamp(t / Math.max(tPre, EPS), 0, 1);
      const sFrac = f * f;
      dotX = startX;
      dotY = startY - prePx + prePx * sFrac;
    } else if (t <= tPre + tArc + EPS && tArc > EPS) {
      // Arc: sample the actual SVG path so the dot follows the rendered arc exactly
      const local = clamp(t - tPre, 0, tArc);
      const f = clamp(local / Math.max(tArc, EPS), 0, 1);
      const L = pathLenRef.current;
      if (pathRef.current && L > 0) {
        const pt = (pathRef.current as any).getPointAtLength(f * L);
        dotX = pt.x; dotY = pt.y;
      } else {
        // Fallback to geometric interpolation that matches the SVG sweep
        const a0 = Math.atan2(startY - cy, startX - cx);
        const a1 = Math.atan2(endY - cy, endX - cx);
        let dAng = a1 - a0;
        dAng = ((dAng + Math.PI) % (2 * Math.PI)) - Math.PI; // (-π, π]
        const clockwise = Boolean(sweepFlag);
        if (clockwise && dAng < 0) dAng += 2 * Math.PI; // clockwise
        if (!clockwise && dAng > 0) dAng -= 2 * Math.PI; // counter-clockwise
        const ang = a0 + dAng * f;
        dotX = cx + Rpx * Math.cos(ang);
        dotY = cy + Rpx * Math.sin(ang);
      }
    } else {
      // Runway (horizontal)
      const local = clamp(t - tPre - tArc, 0, tRun);
      const f = tRun > EPS ? clamp(local / tRun, 0, 1) : 1;
      dotX = endX + runPx * f; // runway to the right
      dotY = endY;
      if (!playing || t >= tTotal - EPS) { dotX = endX + runPx; dotY = endY; }
    }
  }

  const nPct = Math.min(1, n / 10);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm theme-text-secondary">
          t = <b>{t.toFixed(3)}</b> s of <b>{tTotal.toFixed(3)}</b> s
        </div>
        <div className="flex items-center gap-2">
          <button className="theme-btn-secondary" onClick={() => setPlaying(p => !p)}>
            {playing ? "Pause" : "Play"}
          </button>
          <button className="theme-btn-secondary" onClick={() => { setT(0); tRef.current = 0; setPlaying(true); }}>
            Restart
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-auto w-full rounded-xl theme-border-primary theme-bg-secondary"
      >
        {/* axes */}
        <line x1={padding} y1={vh - padding} x2={vw - padding} y2={vh - padding} stroke="rgb(var(--svg-grid))" strokeWidth={2} />
        <line x1={padding} y1={padding} x2={padding} y2={vh - padding} stroke="rgb(var(--svg-grid))" strokeWidth={2} />

        {/* pre-drop vertical */}
        <line x1={startX} y1={startY - prePx} x2={startX} y2={startY} stroke="rgb(var(--svg-path-secondary))" strokeWidth={4} strokeLinecap="round" />
        {/* arc (concave) */}
        <path ref={pathRef} d={`M ${startX},${startY} A ${Rpx},${Rpx} 0 ${largeArc} ${sweepFlag} ${endX},${endY}`} fill="none" stroke="rgb(var(--svg-path-primary))" strokeWidth={4} />
        {/* runway horizontal */}
        <line x1={endX} y1={endY} x2={endX + runPx} y2={endY} stroke="rgb(var(--svg-path-secondary))" strokeWidth={4} strokeLinecap="round" />

        {/* markers/labels */}
        <circle cx={startX} cy={startY - prePx} r={4} fill="rgb(var(--svg-marker))" />
        <text x={startX + 8} y={startY - prePx - 8} fontSize={12} fill="rgb(var(--svg-marker))">drop start</text>
        <circle cx={startX} cy={startY} r={3} fill="rgb(var(--svg-marker))" />
        <text x={startX + 8} y={startY - 8} fontSize={12} fill="rgb(var(--svg-marker))">arc start</text>
        <circle cx={endX} cy={endY} r={3} fill="rgb(var(--svg-marker-end))" />
        <text x={endX + 8} y={endY - 8} fontSize={12} fill="rgb(var(--svg-marker-end))">arc end</text>
        <circle cx={endX + runPx} cy={endY} r={4} fill="rgb(var(--svg-marker-end))" />
        <text x={endX + runPx + 8} y={endY - 8} fontSize={12} fill="rgb(var(--svg-marker-end))">runway end</text>

        {/* moving dot */}
        <circle cx={dotX} cy={dotY} r={6} fill="rgb(var(--text-primary))" />
      </svg>

      <div className="mt-4 grid grid-cols-3 items-center gap-3">
        <div className="col-span-2">
          <div className="text-xs uppercase tracking-wide theme-text-muted mb-1">G-load (n = v²/(r g))</div>
          <div className="h-3 w-full rounded-full theme-bg-tertiary">
            <div className="h-3 rounded-full theme-text-accent" style={{ width: `${nPct * 100}%` }} />
          </div>
          <div className="mt-1 text-sm theme-text-secondary"><b>{n.toFixed(2)} g</b> (bar scales to 10 g)</div>
        </div>
        <div className="text-sm theme-text-secondary">
          v = <b>{v.toFixed(2)}</b> m/s ({msToMph(v).toFixed(1)} mph)
        </div>
      </div>
    </div>
  );
}

// ---------------------------
// Lightweight self-checks (dev aid)
// ---------------------------
(function runSelfChecks(){
  try {
    const s = 19.62; const t = Math.sqrt(2*s/g); if (Math.abs(t - 2) > 1e-6) console.warn("Self-check: t_pre formula off");
    const v=10,r=10; const n=v*v/(r*g); if (Math.abs(n-1.019) > 1e-3) console.warn("Self-check: n formula off");
  } catch (e) { /* swallow */ }
})();
