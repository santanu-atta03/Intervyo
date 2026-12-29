import React from "react";
import { AbsoluteFill, Img, interpolateColors, staticFile, useCurrentFrame } from "remotion";
import {
  BlurIn,
  CamMove,
  CameraRig,
  ClickRing,
  Converge,
  Decode,
  DriftBlob,
  DropIn,
  EASE_PRO,
  FieldCfg,
  FontSpec,
  LiquidIn,
  MacCursor,
  MotionBlur,
  Move,
  Odometer,
  PixelGather,
  PixelSparkle,
  RingDraw,
  RiseTilt,
  SelectReplace,
  Stage,
  StackLines,
  SwapLine,
  TrackIn,
  TypeLine,
  UnderlineDraw,
  WaveNumber,
  WheelPicker,
  WordIn,
  WordWave,
  aeEase,
  camState,
  clamp01,
  collapseOut,
  emergeIn,
  enter,
  fieldGeom,
  layoutLine,
  lerp,
  pressScale,
  prog,
  snapIn,
  springFollow,
  useFontsReady,
  zoomOutThrough,
} from "../motion-pro";
import { FONT } from "../motion-pro/theme";

/*
 * IntervyoAd v3 — Apple x Blinkit High-Voltage Motion Commercial (60s · 1800f @ 30fps · 1920x1080)
 * Exact Brand Palette:
 *   #0A0D12 Jet Black | #FFFFFF Pure White | #F5F5F5 Off-White
 *   #D4D4D8 Silver    | #A1A1AA Zinc Gray  | #FFFA64 Electric Yellow
 * Fonts: Syne (Display) · Plus Jakarta Sans (UI) · Instrument Serif (Editorial Italic) · JetBrains Mono (Code)
 */

export const INTERVYO_AD_DURATION = 1800;

// ---- Exact Brand Palette ----
const BLACK = "#0A0D12";
const WHITE = "#FFFFFF";
const OFFWHITE = "#F5F5F5";
const SILVER = "#D4D4D8";
const ZINC = "#A1A1AA";
const YELLOW = "#FFFA64";
const CARD_SHADOW = "0 40px 90px -24px rgba(10,13,18,.18), 0 14px 28px -12px rgba(10,13,18,.08)";
const DARK_SHADOW = "0 44px 96px -24px rgba(0,0,0,.72), 0 0 0 1px rgba(255,255,255,.10)";

// ---- 60s Beat Grid (30 fps) ----
const HOOK_COLL = 98;
const FIELD: FieldCfg = {
  at: 104,
  start: 112,
  text: "Meta E5 · System Design & Behavioral",
  cpf: 1.05,
  font: { family: FONT.ui, size: 32, weight: 600, letterSpacing: -0.01 },
  from: { w: 28, h: 28 },
  minW: 920,
  h: 112,
  padL: 92,
  padR: 256,
  omega: 0.3,
  zeta: 0.78,
};
const CLICK = 198;
const MORPH = 200;
const FEEDBACK_AT = 365;
const REPLACE_AT = 310;
const MC = 492;
const CUT = 535; // Match cut: feedback readiness ring -> analytics ring
const ODO = 576;
const YEL_START = 690; // Smooth transition into Electric Yellow Brand-Flood
const YEL_AT = 708;
const YEL_OUT = 824;
const DARK_AT = 832; // Nocturnal Wheel Picker
const WHEEL1 = 876;
const WHEEL2 = 922;
const DARK_COLL = 966;
const SPLIT_AT = 976; // 3D Split-Screen Showcase
const DECK_OUT = 1226;
const DECK_AT = 1236; // 3D Photography Deck
const DECK_COLL = 1444;
const PROMISE_AT = 1454; // Brand Promise
const PROMISE_COLL = 1574;
const LOGO = 1584; // Brand Lockup
const SWAP = 1654;
const ECOLL = 1702;
const END = 1712; // End Card

// ---- Multi-Act World Colour (Jet Black -> Off-White -> Electric Yellow Flood -> Jet Black) ----
const bgAt = (f: number) => {
  if (f < HOOK_COLL - 4) return BLACK;
  if (f < HOOK_COLL + 18) {
    const t = EASE_PRO.enter(clamp01((f - (HOOK_COLL - 4)) / 22));
    return interpolateColors(t, [0, 0.5, 1], [BLACK, SILVER, OFFWHITE]);
  }
  if (f < YEL_START) return OFFWHITE;
  if (f < YEL_AT + 12) {
    const t = EASE_PRO.enter(clamp01((f - YEL_START) / 26));
    return interpolateColors(t, [0, 1], [OFFWHITE, YELLOW]);
  }
  if (f < YEL_OUT) return YELLOW;
  if (f < DARK_AT + 16) {
    const t = EASE_PRO.enter(clamp01((f - YEL_OUT) / 24));
    return interpolateColors(t, [0, 0.5, 1], [YELLOW, "#3F3F46", BLACK]);
  }
  return BLACK;
};

// ---- Typography Specs ----
const HOOK_F: FontSpec = { family: FONT.display, size: 88, weight: 800, letterSpacing: -0.04 };
const HLH = 104;
const DARK_F: FontSpec = { family: FONT.display, size: 86, weight: 700, letterSpacing: -0.035 };

const ReadinessRing: React.FC<{ d: number; thick: number; p?: number; trackColor?: string; accent?: string }> = ({
  d,
  thick,
  p = 1,
  trackColor = SILVER,
  accent = YELLOW,
}) => {
  const mask = `radial-gradient(circle, transparent ${d / 2 - thick - 0.5}px, black ${d / 2 - thick}px)`;
  return (
    <div
      style={{
        width: d,
        height: d,
        borderRadius: d,
        background: `conic-gradient(from -90deg, ${BLACK} 0%, ${BLACK} ${p * 35}%, ${accent} ${p * 100}%, ${trackColor} ${p * 100}%)`,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    />
  );
};

const StartBtn: React.FC<{ s: number }> = ({ s }) => (
  <div
    style={{
      height: 76,
      padding: "0 28px",
      borderRadius: 76,
      background: BLACK,
      color: WHITE,
      display: "flex",
      alignItems: "center",
      gap: 10,
      fontFamily: FONT.ui,
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: "-0.01em",
      transform: `scale(${s})`,
      whiteSpace: "nowrap",
    }}
  >
    <span>Launch Round</span>
    <span
      style={{
        width: 28,
        height: 28,
        borderRadius: 28,
        background: YELLOW,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24">
        <path d="M5 12h14M13 6l6 6-6 6" stroke={BLACK} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  </div>
);

/* ---------------- BEAT 1: HIGH-VOLTAGE HOOK (f0 - f112) ---------------- */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame > HOOK_COLL + 16) return null;
  const line2A = layoutLine("interviews", HOOK_F);
  const darkW = layoutLine("in the dark?", HOOK_F).W;
  const gap = HOOK_F.size * 0.24;
  const rowW = line2A.W + gap + darkW;
  const box = { x: rowW / 2 - darkW / 2, y: HLH / 2, w: darkW, h: HOOK_F.size * 0.85 };

  return (
    <Stage keys={collapseOut(HOOK_COLL, 12)}>
      <CameraRig
        keys={[
          { f: 0, zoom: 1.24, cy: 14 },
          { f: 88, zoom: 1.0, cy: 0, ease: EASE_PRO.drift },
        ]}
        drift={{ zoomPerSec: 0.015 }}
      >
        <StackLines
          lineH={HLH}
          dur={16}
          width={1600}
          lines={[
            {
              at: 0,
              node: (
                <div style={{ display: "flex", gap, alignItems: "center" }}>
                  <LiquidIn text="Still" start={-2} font={HOOK_F} ink={WHITE} accent={YELLOW} dur={16} />
                  <span
                    style={{
                      fontFamily: HOOK_F.family,
                      fontSize: HOOK_F.size,
                      fontWeight: 800,
                      letterSpacing: "-0.04em",
                      lineHeight: `${HLH}px`,
                    }}
                  >
                    <Decode text="prepping" start={8} dur={8} ink={WHITE} />
                  </span>
                </div>
              ),
            },
            {
              at: 22,
              node: (
                <div style={{ display: "flex", gap, alignItems: "center" }}>
                  <WordIn text="interviews" start={22} every={3} font={HOOK_F} ink={WHITE} />
                  <WordIn text="in the dark?" start={34} every={3} font={HOOK_F} ink={WHITE} accent={YELLOW} keep={[2]} dur={16} />
                </div>
              ),
            },
          ]}
        />
        <PixelGather at={28} box={box} count={18} cell={20} colors={[YELLOW, WHITE, ZINC]} dur={16} spread={170} />
        <div style={{ position: "absolute", left: "50%", top: "50%", marginTop: 148, transform: "translateX(-50%)" }}>
          <BlurIn
            text="Stop guessing what FAANG interviewers want."
            start={46}
            every={3}
            font={{ family: FONT.ui, size: 30, weight: 500 }}
            ink={ZINC}
            accent={YELLOW}
          />
        </div>
      </CameraRig>
    </Stage>
  );
};

/* ---------------- BEAT 2, 3, 4: SETUP BAR -> LIVE WORKSPACE -> FEEDBACK ---------------- */
const WORKSPACE = { w: 1340, h: 760, r: 34 };
const workspaceGeo = (f: number) => {
  const fg = fieldGeom(MORPH - 1, FIELD);
  const w = springFollow(f, (g) => (g < MORPH ? fg.w : WORKSPACE.w), MORPH - 1, 0.24, 0.74);
  const h = springFollow(f, (g) => (g < MORPH ? fg.h : WORKSPACE.h), MORPH - 1, 0.26, 0.74);
  const k = clamp01((h - FIELD.h) / (WORKSPACE.h - FIELD.h));
  return { w, h, r: lerp(h / 2, WORKSPACE.r, clamp01(k * 3)), k };
};

const Waveform: React.FC<{ f: number; active: boolean }> = ({ f, active }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 5, height: 42 }}>
    {Array.from({ length: 20 }).map((_, i) => {
      const wave = active ? 0.3 + 0.7 * Math.abs(Math.sin(f * 0.24 + i * 0.62)) : 0.2;
      return (
        <div
          key={i}
          style={{
            width: 5,
            height: Math.round(8 + wave * 34),
            borderRadius: 4,
            background: i % 4 === 0 ? YELLOW : BLACK,
          }}
        />
      );
    })}
  </div>
);

const InterviewWorkspace: React.FC = () => {
  const frame = useCurrentFrame();
  const sec = Math.max(1, Math.floor((frame - MORPH) / 30) + 1);
  const timeStr = `00:${sec < 10 ? "0" : ""}${sec}`;
  const headerIn = EASE_PRO.enterSnap(clamp01((frame - MORPH) / 12));
  const leftIn = EASE_PRO.enterSnap(clamp01((frame - MORPH - 3) / 14));
  const rightIn = EASE_PRO.enterSnap(clamp01((frame - MORPH - 5) / 14));

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: WORKSPACE.w,
        height: WORKSPACE.h,
        marginLeft: -WORKSPACE.w / 2,
        marginTop: -WORKSPACE.h / 2,
        padding: "34px 40px",
        boxSizing: "border-box",
        fontFamily: FONT.ui,
        display: "flex",
        flexDirection: "column",
        gap: 24,
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: headerIn,
          transform: `translateY(${(1 - headerIn) * 14}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Img src={staticFile("assets/intervyo_logo.png")} style={{ width: 34, height: 34, objectFit: "contain" }} />
          <span style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: 800, color: BLACK, letterSpacing: "-0.03em" }}>
            intervyo.
          </span>
          <span
            style={{
              marginLeft: 8,
              padding: "6px 14px",
              borderRadius: 99,
              background: YELLOW,
              color: BLACK,
              fontSize: 16,
              fontWeight: 800,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: 8, background: BLACK }} />
            LIVE AI SIMULATION
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontFamily: FONT.mono, fontSize: 20, fontWeight: 700, color: ZINC }}>{timeStr}</span>
          <span style={{ padding: "8px 16px", borderRadius: 12, background: OFFWHITE, border: `1px solid ${SILVER}`, fontSize: 18, fontWeight: 700, color: BLACK }}>
            Meta E5 · System Design
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div style={{ display: "flex", gap: 24, flex: 1, minHeight: 0 }}>
        {/* Left: AI Interviewer Card */}
        <div
          style={{
            flex: "0 0 490px",
            borderRadius: 26,
            background: OFFWHITE,
            border: `1px solid ${SILVER}`,
            padding: 28,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            opacity: leftIn,
            transform: `translateY(${(1 - leftIn) * 18}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 66, height: 66, borderRadius: 20, overflow: "hidden", background: BLACK, border: `2px solid ${YELLOW}` }}>
              <Img src={staticFile("assets/studio_mic.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: BLACK }}>AI Principal Architect</div>
              <div style={{ fontSize: 16, color: "#52525B", fontWeight: 600 }}>Real-Time Voice & Rubric</div>
            </div>
          </div>

          <div style={{ padding: "22px 24px", borderRadius: 20, background: WHITE, border: `1px solid ${SILVER}` }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: ZINC, marginBottom: 10, letterSpacing: "0.08em" }}>LIVE PROMPT</div>
            <TypeLine
              text="How would you shard a 10M QPS feed without hot-partition bottlenecks?"
              start={MORPH + 8}
              cpf={1.4}
              caret="bar"
              caretColor={BLACK}
              style={{ fontSize: 24, lineHeight: 1.4, fontWeight: 600, color: BLACK }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Waveform f={frame} active={frame > MORPH + 16} />
            <span style={{ fontFamily: FONT.mono, fontSize: 15, fontWeight: 700, color: BLACK, background: YELLOW, padding: "5px 10px", borderRadius: 8 }}>
              140ms
            </span>
          </div>
        </div>

        {/* Right: Jet Black Terminal & Weakness Predictor */}
        <div
          style={{
            flex: 1,
            borderRadius: 26,
            background: BLACK,
            padding: 30,
            color: WHITE,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            opacity: rightIn,
            transform: `translateY(${(1 - rightIn) * 18}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontFamily: FONT.mono, fontSize: 15, fontWeight: 700, color: ZINC, letterSpacing: "0.06em" }}>
              WEAKNESS PREDICTOR · AST & RUBRIC
            </span>
            <span style={{ padding: "6px 14px", borderRadius: 99, background: YELLOW, color: BLACK, fontSize: 14, fontWeight: 800 }}>
              AUTO-REFINE
            </span>
          </div>

          <div style={{ padding: "24px 26px", borderRadius: 20, background: "#141820", border: "1px solid rgba(255,255,255,.10)" }}>
            <div style={{ fontSize: 15, color: ZINC, marginBottom: 10 }}>Candidate Answer Upgrade</div>
            <SelectReplace
              from="We just add more database servers to scale."
              to="Shard by user_id + write-through Redis cache."
              at={REPLACE_AT}
              font={{ family: FONT.ui, size: 28, weight: 700, letterSpacing: -0.01 }}
              ink={WHITE}
              color={YELLOW}
              selDur={10}
              hold={6}
              cpf={1.3}
            />
          </div>

          <div style={{ display: "flex", gap: 14 }}>
            {[
              { label: "System Design", score: "9.4" },
              { label: "Brevity & STAR", score: "9.1" },
              { label: "Edge Cases", score: "9.6" },
            ].map((m, idx) => {
              const t = EASE_PRO.enterSnap(clamp01((frame - (MORPH + 42 + idx * 6)) / 16));
              return (
                <div
                  key={m.label}
                  style={{
                    flex: 1,
                    padding: "16px 18px",
                    borderRadius: 18,
                    background: "rgba(255,255,255,.06)",
                    border: "1px solid rgba(255,255,255,.10)",
                    opacity: t,
                    transform: `translateY(${(1 - t) * 14}px)`,
                  }}
                >
                  <div style={{ fontSize: 15, color: ZINC, fontWeight: 500 }}>{m.label}</div>
                  <div style={{ fontFamily: FONT.display, fontSize: 32, fontWeight: 800, color: YELLOW, marginTop: 4 }}>{m.score}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const HeroObject: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < FIELD.at) return null;
  const fg = fieldGeom(frame, FIELD);
  const cg = frame >= MORPH ? workspaceGeo(frame) : null;
  const w = cg ? cg.w : fg.w;
  const h = cg ? cg.h : fg.h;
  const r = cg ? cg.r : fg.r;
  const grow = fg.grow;
  const bg = interpolateColors(clamp01(grow * 1.6), [0, 1], [YELLOW, WHITE]);
  const fieldOp = clamp01((grow - 0.4) / 0.35) * (1 - clamp01((frame - MORPH) / 4));
  const n = frame < FIELD.start ? 0 : Math.min(FIELD.text.length, Math.floor((frame - FIELD.start) * FIELD.cpf));
  const caretOn = frame < CLICK && (n < FIELD.text.length || Math.floor((frame - FIELD.start) / 8) % 2 === 0);

  return (
    <>
      <Stage keys={emergeIn(FIELD.at - 2, 16, 0.8)}>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: w,
            height: h,
            marginLeft: -w / 2,
            marginTop: -h / 2,
            borderRadius: r,
            background: bg,
            border: `1px solid ${SILVER}`,
            boxShadow: grow > 0.3 ? CARD_SHADOW : undefined,
            overflow: "hidden",
          }}
        >
          {fieldOp > 0.01 ? (
            <div style={{ position: "absolute", inset: 0, opacity: fieldOp, filter: frame > MORPH ? `blur(${clamp01((frame - MORPH) / 4) * 8}px)` : undefined }}>
              <div style={{ position: "absolute", left: 0, top: 0, width: FIELD.padL, height: h, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ReadinessRing d={48} thick={7} p={0.85} />
              </div>
              <div
                style={{
                  position: "absolute",
                  left: FIELD.padL,
                  top: 0,
                  height: h,
                  width: Math.max(0, w - FIELD.padL - FIELD.padR),
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  whiteSpace: "pre",
                  fontFamily: FIELD.font.family,
                  fontSize: FIELD.font.size,
                  fontWeight: 600,
                  color: BLACK,
                }}
              >
                <span>{FIELD.text.slice(0, n)}</span>
                {caretOn ? <span style={{ display: "inline-block", width: 3, height: 38, background: BLACK, marginLeft: 2, borderRadius: 2 }} /> : null}
              </div>
              <div style={{ position: "absolute", right: 18, top: 0, width: FIELD.padR - 18, height: h, display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                <StartBtn s={pressScale(frame, CLICK, 0.06)} />
              </div>
            </div>
          ) : null}
          {cg && cg.k > 0.05 ? (
            <div style={{ position: "absolute", inset: 0, opacity: clamp01((cg.k - 0.05) / 0.25) * (1 - EASE_PRO.exit(clamp01((frame - MC - 6) / 16))) }}>
              <InterviewWorkspace />
            </div>
          ) : null}
        </div>
      </Stage>
      {frame < MORPH ? <RingDraw at={146} w={w} h={h} color={BLACK} dur={12} fadeAt={190} /> : null}
    </>
  );
};

const NOTE = { y: -WORKSPACE.h / 2 - 74, w: 720, h: 108 };
const ICON = { x: -NOTE.w / 2 + 26 + 28, y: NOTE.y, d: 56 };
const FeedbackBanner: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < FEEDBACK_AT) return null;
  const cardFade = 1 - EASE_PRO.exit(clamp01((frame - (CUT - 10)) / 10));
  return (
    <Move keys={snapIn(FEEDBACK_AT, { dir: "down", dist: 80, dur: 18, y: NOTE.y })}>
      <div
        style={{
          width: NOTE.w,
          height: NOTE.h,
          borderRadius: 30,
          background: `rgba(255,255,255,${0.98 * cardFade})`,
          border: cardFade > 0.05 ? `1px solid ${SILVER}` : undefined,
          boxShadow: cardFade > 0.05 ? CARD_SHADOW : undefined,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "0 26px",
          boxSizing: "border-box",
          fontFamily: FONT.ui,
        }}
      >
        <ReadinessRing d={ICON.d} thick={8} p={0.94} />
        <div style={{ flex: 1, opacity: 1 - EASE_PRO.exit(clamp01((frame - MC - 12) / 14)) }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: BLACK }}>Real-Time Feedback</div>
          <TypeLine text="Partition strategy verified · Readiness +32%" start={FEEDBACK_AT + 8} cpf={1.4} caret="none" style={{ fontSize: 20, color: "#52525B" }} />
        </div>
        <div style={{ fontSize: 15, fontWeight: 800, color: BLACK, background: YELLOW, padding: "5px 12px", borderRadius: 99, opacity: 1 - clamp01((frame - MC - 12) / 10) }}>
          LIVE
        </div>
      </div>
    </Move>
  );
};

/* ---------------- LIGHT WORLD CAMERA ---------------- */
const LIGHT_KEYS = [{ f: 102, zoom: 1.0, cy: 0 }];
const LIGHT_DRIFT = { zoomPerSec: 0.016 };
const BASE_MOVES: CamMove[] = [
  { at: 102, dur: 44, zoom: 1.24 },
  { at: 168, dur: 30, zoom: 1.06, ease: EASE_PRO.drift },
  { at: 196, dur: 42, zoom: 0.68, ease: aeEase(50, 85) },
  { at: 244, dur: 110, zoom: 1.1, x: 40, ease: EASE_PRO.drift },
  { at: 360, dur: 132, zoom: 1.16, y: -56, x: 0, ease: EASE_PRO.drift },
];
const MC_ZOOM_AT_CUT = 4.6;
const mcMove = (): CamMove => {
  const base = camState(CUT, { keys: LIGHT_KEYS, moves: BASE_MOVES, drift: LIGHT_DRIFT });
  return { at: MC, dur: CUT - MC, zoom: MC_ZOOM_AT_CUT / base.zoom, x: ICON.x - base.cx, y: ICON.y - base.cy, ease: aeEase(70, 0) };
};

const LightWorld: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < FIELD.at - 4) return null;
  const moves = [...BASE_MOVES, mcMove()];
  const fw = (f: number) => prog(f, 110, 18, EASE_PRO.moveSoft) * (1 - prog(f, 168, 30, EASE_PRO.move));
  const followX = (f: number) => springFollow(f, (g) => fieldGeom(g, FIELD).caret * 0.35, 104, 0.16);
  const extra = (f: number) => ({ cx: fw(f) * followX(f) });
  const btnX = fieldGeom(CLICK, FIELD).w / 2 - FIELD.padR / 2;

  return (
    <CameraRig keys={LIGHT_KEYS} moves={moves} drift={LIGHT_DRIFT} extra={extra}>
      <FeedbackBanner />
      <HeroObject />
      {frame >= CLICK - 2 && frame < CLICK + 14 ? <ClickRing at={CLICK} w={200} h={76} x={btnX} color={BLACK} /> : null}
      <MacCursor
        appearAt={168}
        hideAt={MORPH + 10}
        size={46}
        keys={[
          { f: 168, x: 520, y: 340, kind: "arrow" },
          { f: CLICK - 8, x: btnX + 8, y: 8, kind: "arrow", bend: 0.22 },
          { f: CLICK - 6, x: btnX + 8, y: 8, kind: "hand" },
          { f: CLICK, x: btnX + 8, y: 8, kind: "hand", click: true },
        ]}
      />
    </CameraRig>
  );
};

/* ---------------- BEAT 5: PERFORMANCE ANALYTICS (Match Cut -> Ring) ---------------- */
const RING_D = 450;
const StatsWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const p = lerp(0.35, 0.94, EASE_PRO.move(clamp01((frame - ODO) / 18)));
  const numF: FontSpec = { family: FONT.display, size: 112, weight: 800, letterSpacing: -0.05 };
  const fadeOut = 1 - EASE_PRO.exit(clamp01((frame - YEL_START - 4) / 14));
  const pillL = EASE_PRO.enterSnap(clamp01((frame - CUT - 16) / 18));
  const pillR = EASE_PRO.enterSnap(clamp01((frame - CUT - 22) / 18));

  return (
    <CameraRig
      keys={[
        { f: CUT, zoom: (ICON.d * MC_ZOOM_AT_CUT) / RING_D },
        { f: CUT + 26, zoom: 1.0, ease: aeEase(0, 75) },
      ]}
      moves={[
        { at: CUT + 18, dur: 110, zoom: 1.18, y: 10, ease: EASE_PRO.drift },
        { at: YEL_START, dur: 28, zoom: 3.2, ease: aeEase(70, 0) },
      ]}
      drift={{ zoomPerSec: 0.012 }}
    >
      <div style={{ position: "absolute", left: "50%", top: "50%", marginTop: -350, transform: "translateX(-50%)", opacity: fadeOut }}>
        <TrackIn text="MEASURABLE READINESS" at={CUT + 8} font={{ family: FONT.mono, size: 22, weight: 700 }} ink={BLACK} />
      </div>

      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          marginLeft: -RING_D / 2,
          marginTop: -RING_D / 2 - 10,
          transform: `rotate(${(frame - CUT) * 0.35}deg)`,
          opacity: 1 - EASE_PRO.exit(clamp01((frame - (YEL_AT - 8)) / 12)),
        }}
      >
        <ReadinessRing d={RING_D} thick={64} p={p} />
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "50%",
          marginTop: -10 - 65,
          height: 130,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: numF.family,
          fontSize: numF.size,
          fontWeight: 800,
          color: BLACK,
          opacity: clamp01((frame - CUT - 4) / 6) * fadeOut,
        }}
      >
        <WaveNumber values={[{ v: "62%", at: 0 }, { v: "94%", at: ODO }]} ink={BLACK} accent={BLACK} dur={16} stagger={1.5} />
      </div>

      <div style={{ position: "absolute", left: "50%", top: "50%", marginTop: RING_D / 2 + 28, transform: "translateX(-50%)", opacity: fadeOut }}>
        <WordIn text="Offer Readiness Score" start={CUT + 10} every={3} font={{ family: FONT.ui, size: 34, weight: 700 }} ink={BLACK} />
      </div>

      {/* Left 3D Metric Card */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          marginLeft: -660,
          marginTop: -60,
          width: 300,
          padding: "24px 28px",
          borderRadius: 24,
          background: WHITE,
          border: `1px solid ${SILVER}`,
          boxShadow: CARD_SHADOW,
          opacity: pillL * fadeOut,
          transform: `perspective(1200px) rotateY(8deg) translateX(${(1 - pillL) * -40}px)`,
          fontFamily: FONT.ui,
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 700, color: ZINC }}>STAR Clarity</div>
        <div style={{ fontFamily: FONT.display, fontSize: 48, fontWeight: 800, color: BLACK, marginTop: 4 }}>
          <Odometer values={[{ v: "7.1", at: 0 }, { v: "9.4", at: ODO + 8 }]} dur={10} />
          <span style={{ fontSize: 22, color: ZINC }}> /10</span>
        </div>
      </div>

      {/* Right 3D Metric Card */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          marginLeft: 360,
          marginTop: -60,
          width: 300,
          padding: "24px 28px",
          borderRadius: 24,
          background: BLACK,
          boxShadow: CARD_SHADOW,
          opacity: pillR * fadeOut,
          transform: `perspective(1200px) rotateY(-8deg) translateX(${(1 - pillR) * 40}px)`,
          fontFamily: FONT.ui,
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 700, color: ZINC }}>Blind Spots Fixed</div>
        <div style={{ fontFamily: FONT.display, fontSize: 48, fontWeight: 800, color: YELLOW, marginTop: 4 }}>
          <Odometer values={[{ v: "02", at: 0 }, { v: "14", at: ODO + 12 }]} dur={10} />
        </div>
      </div>
    </CameraRig>
  );
};

/* ---------------- BEAT 6: ELECTRIC YELLOW BRAND-FLOOD (f708 - f832) ---------------- */
const YellowFlood: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < YEL_AT - 4 || frame > DARK_AT + 12) return null;
  const fBig: FontSpec = { family: FONT.display, size: 68, weight: 800, letterSpacing: -0.035 };
  return (
    <Stage keys={[...emergeIn(YEL_AT, 16, 0.85), ...collapseOut(YEL_OUT, 12)]}>
      <CameraRig keys={[{ f: YEL_AT, zoom: 1.0 }]} moves={[{ at: YEL_AT, dur: 118, zoom: 1.08, rot: -1.0, ease: EASE_PRO.drift }]} drift={{ zoomPerSec: 0.012 }}>
        <StackLines
          lineH={88}
          dur={14}
          width={1760}
          lines={[
            { at: YEL_AT + 4, node: <RiseTilt text="EVERY ROUND." start={YEL_AT + 4} every={4} font={fBig} ink={BLACK} accent={BLACK} /> },
            { at: YEL_AT + 28, node: <WordWave text="EVERY ROLE." start={YEL_AT + 28} every={4} font={fBig} ink={BLACK} accent={BLACK} /> },
            {
              at: YEL_AT + 54,
              node: (
                <UnderlineDraw at={YEL_AT + 72} dur={14} color={BLACK} thickness={0.07} offset={0.12}>
                  <DropIn text="ZERO GUESSWORK." start={YEL_AT + 54} every={4} font={fBig} ink={BLACK} accent={BLACK} />
                </UnderlineDraw>
              ),
            },
          ]}
        />
        <div style={{ position: "absolute", left: "50%", top: "50%", marginTop: 210, transform: "translateX(-50%)" }}>
          <WordIn text="Technical · System Design · Behavioral · Leadership" start={YEL_AT + 64} every={2} font={{ family: FONT.ui, size: 26, weight: 700 }} ink={BLACK} />
        </div>
      </CameraRig>
    </Stage>
  );
};

/* ---------------- BEAT 7: NOCTURNAL WHEEL PICKER (f832 - f976) ---------------- */
const WHEEL_ITEMS = ["autonomous.", "calibrated.", "offer-ready."];
const DarkStatement: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < DARK_AT - 4 || frame > SPLIT_AT + 10) return null;
  const onW = layoutLine("is now", DARK_F).W;
  const itemW = Math.max(...WHEEL_ITEMS.map((t) => layoutLine(t, DARK_F).W));
  const gap = DARK_F.size * 0.25;
  const rowW = onW + gap + itemW;
  const wheelIn = EASE_PRO.enterSnap(clamp01((frame - DARK_AT - 14) / 18));

  return (
    <Stage keys={[...emergeIn(DARK_AT, 18, 0.85), ...collapseOut(DARK_COLL, 12)]}>
      <CameraRig keys={[{ f: DARK_AT, zoom: 1.0 }]} moves={[{ at: DARK_AT, dur: 140, zoom: 1.24, rot: 1.2, ease: EASE_PRO.drift }]} drift={{ zoomPerSec: 0.012 }}>
        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -layoutLine("Your interview prep", DARK_F).W / 2, marginTop: -DARK_F.size * 1.3 - 8 }}>
          <BlurIn text="Your interview prep" start={DARK_AT + 2} every={4} font={DARK_F} ink={WHITE} accent={YELLOW} />
        </div>
        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -rowW / 2, marginTop: 8, display: "flex", gap, alignItems: "center" }}>
          <WordIn text="is now" start={DARK_AT + 12} font={DARK_F} ink={WHITE} dist={26} />
          <div style={{ opacity: wheelIn, filter: wheelIn < 1 ? `blur(${(1 - wheelIn) * 8}px)` : undefined, transform: `translateY(${(1 - wheelIn) * 24}px)` }}>
            <WheelPicker
              itemH={DARK_F.size * 1.25}
              width={itemW}
              at={[WHEEL1, WHEEL2]}
              dur={15}
              step={32}
              window={1.5}
              items={WHEEL_ITEMS.map((t, i) => (
                <span key={t} style={{ fontFamily: i === 2 ? FONT.serif : DARK_F.family, fontStyle: i === 2 ? "italic" : "normal", fontSize: i === 2 ? 98 : DARK_F.size, fontWeight: 700, whiteSpace: "pre", color: i === 2 ? YELLOW : WHITE }}>
                  {t}
                </span>
              ))}
            />
          </div>
        </div>
      </CameraRig>
    </Stage>
  );
};

/* ---------------- BEAT 8: 3D SPLIT-SCREEN STUDIO SHOWCASE (f976 - f1236) ---------------- */
const SplitShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < SPLIT_AT - 4 || frame > DECK_OUT + 16) return null;
  const featF: FontSpec = { family: FONT.display, size: 36, weight: 700, letterSpacing: -0.025 };

  return (
    <Stage keys={[...emergeIn(SPLIT_AT, 20, 0.74), ...zoomOutThrough(DECK_OUT, 16, 1.85)]}>
      <CameraRig keys={[{ f: SPLIT_AT, zoom: 1.0, cx: -20 }]} moves={[{ at: SPLIT_AT + 10, dur: 240, zoom: 1.12, x: 45, ease: EASE_PRO.drift }]} drift={{ zoomPerSec: 0.01 }}>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 1580,
            height: 780,
            marginLeft: -790,
            marginTop: -390,
            display: "flex",
            alignItems: "center",
            gap: 68,
          }}
        >
          {/* Left: 3D Tilted Studio Frame (anchor="flow" keeps it locked to left column!) */}
          <Move
            anchor="flow"
            keys={enter(SPLIT_AT + 4, { dir: "left", dist: 100, dur: 24, scale: 0.92 })}
            float={{ amp: 8, period: 160, phase: 0 }}
            style={{ flex: "0 0 700px" }}
          >
            <div
              style={{
                width: 700,
                height: 660,
                borderRadius: 34,
                overflow: "hidden",
                boxShadow: DARK_SHADOW,
                border: "1px solid rgba(255,255,255,.14)",
                transform: "perspective(1400px) rotateY(7deg)",
                position: "relative",
              }}
            >
              <Img src={staticFile("assets/macbook_dark.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <div
                style={{
                  position: "absolute",
                  left: 24,
                  bottom: 24,
                  padding: "10px 18px",
                  borderRadius: 99,
                  background: YELLOW,
                  color: BLACK,
                  fontFamily: FONT.mono,
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                INTERVYO STUDIO · 24/7
              </div>
            </div>
          </Move>

          {/* Right: Title + 3 Staggered Feature Cards */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24, fontFamily: FONT.ui }}>
            <div style={{ marginBottom: 4 }}>
              <TrackIn text="BUILT FOR HIGH-STAKES TECH" at={SPLIT_AT + 8} font={{ family: FONT.mono, size: 18, weight: 700 }} ink={YELLOW} />
            </div>
            {[
              {
                num: "01",
                at: SPLIT_AT + 18,
                sub: "Real-time AI voice & live coding pressure",
                node: <RiseTilt text="Autonomous Mock Interviews" start={SPLIT_AT + 20} every={4} font={featF} ink={WHITE} accent={YELLOW} />,
              },
              {
                num: "02",
                at: SPLIT_AT + 64,
                sub: "Pinpoint pauses, filler words & reasoning gaps",
                node: <WordWave text="Interview Replay" start={SPLIT_AT + 66} every={4} font={featF} ink={WHITE} accent={YELLOW} />,
              },
              {
                num: "03",
                at: SPLIT_AT + 110,
                sub: "Calibrated for FAANG, startups & Staff+ loops",
                node: <TrackIn text="Role-Specific Rubrics" at={SPLIT_AT + 112} font={featF} ink={WHITE} />,
              },
            ].map((item) => {
              const cardIn = EASE_PRO.enterSnap(clamp01((frame - item.at) / 18));
              const subIn = EASE_PRO.enterSnap(clamp01((frame - (item.at + 10)) / 16));
              return (
                <div
                  key={item.num}
                  style={{
                    padding: "24px 30px",
                    borderRadius: 24,
                    background: "rgba(255,255,255,.05)",
                    border: "1px solid rgba(255,255,255,.10)",
                    opacity: cardIn,
                    transform: `translateY(${(1 - cardIn) * 20}px)`,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 20,
                  }}
                >
                  <span style={{ fontFamily: FONT.mono, fontSize: 20, fontWeight: 700, color: YELLOW, marginTop: 8 }}>{item.num}</span>
                  <div>
                    <div style={{ minHeight: 46, display: "flex", alignItems: "center" }}>{item.node}</div>
                    <div style={{ marginTop: 8, fontSize: 21, color: ZINC, opacity: subIn }}>{item.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CameraRig>
    </Stage>
  );
};

/* ---------------- BEAT 9: 3D PHOTOGRAPHY DECK (f1236 - f1454) ---------------- */
const PhotoDeck: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < DECK_AT - 4 || frame > DECK_COLL + 18) return null;

  const cards = [
    { src: "assets/desk_prep.png", tag: "Personalized Setup", rot: -6, x: -460, y: 24, at: DECK_AT + 8 },
    { src: "assets/studio_mic.png", tag: "Voice-First AI", rot: 0, x: 0, y: -16, at: DECK_AT + 2 },
    { src: "assets/team_interview.png", tag: "Real-World Loops", rot: 6, x: 460, y: 24, at: DECK_AT + 14 },
  ];

  return (
    <Stage keys={[...emergeIn(DECK_AT, 20, 0.85), ...collapseOut(DECK_COLL, 14)]}>
      <CameraRig keys={[{ f: DECK_AT, zoom: 1.0, cx: -40 }]} moves={[{ at: DECK_AT, dur: 210, zoom: 1.15, x: 80, ease: EASE_PRO.drift }]} drift={{ zoomPerSec: 0.01 }}>
        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -layoutLine("Practice like it's real.", { family: FONT.display, size: 58, weight: 800 }).W / 2, marginTop: -380 }}>
          <WordIn text="Practice like it's real." start={DECK_AT + 4} every={3} font={{ family: FONT.display, size: 58, weight: 800, letterSpacing: -0.03 }} ink={WHITE} accent={YELLOW} keep={[3]} />
        </div>

        {cards.map((c) => {
          const t = EASE_PRO.enterSnap(clamp01((frame - c.at) / 20));
          return (
            <div
              key={c.tag}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 440,
                height: 520,
                marginLeft: -220 + c.x,
                marginTop: -210 + c.y,
                borderRadius: 28,
                overflow: "hidden",
                background: "#141820",
                boxShadow: DARK_SHADOW,
                border: "1px solid rgba(255,255,255,.14)",
                opacity: t,
                transform: `translateY(${(1 - t) * 50}px) rotate(${c.rot}deg) scale(${0.92 + 0.08 * t})`,
              }}
            >
              <Img src={staticFile(c.src)} style={{ width: "100%", height: "82%", objectFit: "cover" }} />
              <div style={{ height: "18%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", fontFamily: FONT.ui }}>
                <span style={{ fontSize: 22, fontWeight: 700, color: WHITE }}>{c.tag}</span>
                <span style={{ width: 12, height: 12, borderRadius: 12, background: YELLOW }} />
              </div>
            </div>
          );
        })}
      </CameraRig>
    </Stage>
  );
};

/* ---------------- BEAT 10: THE BRAND PROMISE (f1454 - f1584) ---------------- */
const PromiseBeat: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < PROMISE_AT - 4 || frame > PROMISE_COLL + 16) return null;
  const f1: FontSpec = { family: FONT.ui, size: 52, weight: 600, letterSpacing: -0.025 };
  const f2: FontSpec = { family: FONT.display, size: 64, weight: 800, letterSpacing: -0.03 };
  const w2 = layoutLine("your unfair advantage.", f2).W;

  return (
    <Stage keys={[...emergeIn(PROMISE_AT, 16, 0.8), ...collapseOut(PROMISE_COLL, 12)]}>
      <CameraRig keys={[{ f: PROMISE_AT, zoom: 1.0 }]} moves={[{ at: PROMISE_AT, dur: 120, zoom: 1.1, ease: EASE_PRO.drift }]} drift={{ zoomPerSec: 0.012 }}>
        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -layoutLine("Turn preparation into", f1).W / 2, marginTop: -84 }}>
          <Converge text="Turn preparation into" start={PROMISE_AT + 4} every={3} font={f1} ink={SILVER} accent={YELLOW} glyphs={8} glyphColor={YELLOW} />
        </div>
        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -w2 / 2, marginTop: 10 }}>
          <UnderlineDraw at={PROMISE_AT + 54} dur={16} color={YELLOW} thickness={0.07} offset={0.14}>
            <DropIn text="your unfair advantage." start={PROMISE_AT + 34} every={4} font={f2} ink={WHITE} accent={YELLOW} keep={[1, 2]} />
          </UnderlineDraw>
        </div>
        <PixelSparkle at={PROMISE_AT + 44} box={{ x: 0, y: 40, w: w2 * 0.7, h: 80 }} cell={20} colors={[YELLOW, WHITE, ZINC]} life={14} peak={9} />
      </CameraRig>
    </Stage>
  );
};

/* ---------------- BEAT 11: BRAND LOCKUP & END CARD (f1584 - f1800) ---------------- */
const Logo: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < LOGO - 4 || frame > ECOLL + 16) return null;
  const draw = EASE_PRO.enter(clamp01((frame - LOGO) / 24));
  const circ = 2 * Math.PI * 76;
  const tagF: FontSpec = { family: FONT.ui, size: 38, weight: 600, letterSpacing: -0.01 };
  const tagW = Math.max(layoutLine("Practice less.", tagF).W, layoutLine("Land the offer.", tagF).W);
  const wmF: FontSpec = { family: FONT.display, size: 112, weight: 800, letterSpacing: -0.05 };
  const wmW = layoutLine("intervyo.", wmF).W;

  return (
    <Stage keys={[...emergeIn(LOGO, 22), ...collapseOut(ECOLL, 10, 0.55)]}>
      <CameraRig keys={[{ f: LOGO, zoom: 1.0 }]} moves={[{ at: LOGO, dur: 118, zoom: 1.24, y: -6, ease: EASE_PRO.drift }]} drift={{ zoomPerSec: 0.012 }}>
        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -92, marginTop: -92 - 92 }}>
          <svg width={184} height={184} viewBox="0 0 184 184" style={{ transform: `rotate(${-90 + (1 - draw) * -140}deg)` }}>
            <circle cx={92} cy={92} r={76} fill="none" stroke={YELLOW} strokeWidth={12} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - draw)} />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Img src={staticFile("assets/intervyo_logo.png")} style={{ width: 68, height: 68, objectFit: "contain", filter: "invert(1)", mixBlendMode: "screen" }} />
          </div>
        </div>

        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -wmW / 2, marginTop: 48 }}>
          <WordIn text="intervyo." start={LOGO + 10} font={wmF} ink={WHITE} accent={YELLOW} />
        </div>

        <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -tagW / 2, marginTop: 192, width: tagW, display: "flex", justifyContent: "center" }}>
          {frame < SWAP ? (
            <WordIn text="Practice less." start={LOGO + 24} every={4} font={tagF} ink={ZINC} />
          ) : (
            <SwapLine from="Practice less." to="Land the offer." at={SWAP} font={tagF} ink={ZINC} accent={YELLOW} />
          )}
        </div>
      </CameraRig>
    </Stage>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < END - 4) return null;
  const t = clamp01((frame - END) / (INTERVYO_AD_DURATION - END));
  return (
    <Stage keys={emergeIn(END, 22, 0.5)}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, transform: `scale(${lerp(1, 1.1, EASE_PRO.drift(t))})` }}>
          <div
            style={{
              fontFamily: FONT.display,
              fontSize: 88,
              fontWeight: 800,
              letterSpacing: "-0.04em",
              color: WHITE,
              textShadow: "0 0 28px rgba(255,250,100,.35)",
            }}
          >
            intervyo<span style={{ color: YELLOW }}>.tech</span>
          </div>
          <div style={{ fontFamily: FONT.ui, fontSize: 28, fontWeight: 500, color: ZINC }}>
            AI-Powered Interview Mastery
          </div>
          <div
            style={{
              marginTop: 8,
              padding: "14px 34px",
              borderRadius: 99,
              background: YELLOW,
              color: BLACK,
              fontFamily: FONT.ui,
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            Start Your Free Simulation →
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};

/* ---------------- BACKDROP (outside MotionBlur so gradients never band) ---------------- */
const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const isLight = frame >= HOOK_COLL + 10 && frame < YEL_START + 10;
  const isYellow = frame >= YEL_AT && frame < YEL_OUT;
  return (
    <AbsoluteFill style={{ background: bgAt(frame), overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: isLight ? 0.5 : 0 }}>
        <DriftBlob x={-520} y={-360} size={1100} color={YELLOW} opacity={0.35} period={260} />
        <DriftBlob x={540} y={380} size={980} color={SILVER} opacity={0.55} period={300} phase={90} />
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: !isLight && !isYellow ? 1 : 0 }}>
        <DriftBlob x={0} y={480} size={1400} color={YELLOW} opacity={0.18} period={220} ay={70} />
        <DriftBlob x={-560} y={-400} size={920} color="#27272A" opacity={0.45} period={280} phase={60} />
      </div>
    </AbsoluteFill>
  );
};

export const IntervyoAd: React.FC<{ mb?: number }> = ({ mb = 10 }) => {
  useFontsReady();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Backdrop />
      <MotionBlur
        samples={mb}
        shutter={180}
        boost={{
          samples: 14,
          windows: [
            [94, 118],
            [196, 222],
            [492, 540],
            [690, 725],
            [820, 848],
            [1222, 1248],
            [1570, 1598],
          ],
        }}
      >
        <Hook />
        {frame < CUT + 2 ? <LightWorld /> : null}
        {frame >= CUT && frame < YEL_AT + 4 ? <StatsWorld /> : null}
        <YellowFlood />
        <DarkStatement />
        <SplitShowcase />
        <PhotoDeck />
        <PromiseBeat />
        <Logo />
        <EndCard />
      </MotionBlur>
    </AbsoluteFill>
  );
};
