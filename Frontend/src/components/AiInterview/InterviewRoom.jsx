import React, {
  useCallback,
  useEffect,
  useMemo,
  useContext,
  useRef,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import io from "socket.io-client";
import Editor from "@monaco-editor/react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle,
  ChevronDown,
  Clock3,
  Code2,
  FileCode2,
  Maximize2,
  MessageSquare,
  Mic,
  Minimize2,
  Phone,
  Play,
  Send,
  Settings2,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { IntervyoLoader } from "../Loader/Loader";

import {
  getInterviewById,
  getInterviewSession,
  startInterview,
  completeInterview,
} from "../../services/operations/aiInterviewApi";
import { BASE_URL } from "../../services/apis";
import { ThemeContext } from "../shared/ThemeContext";
import BodyLanguageCoach from "./BodyLanguageCoach";
import { setUser } from "../../slices/profileSlice";

const ROOM_CSS = `
.ir-root {
  --ir-ink: #111111;
  --ir-on-ink: #ffffff;
  --ir-canvas: #ffffff;
  --ir-cloud: #f5f5f5;
  --ir-hairline: #cacacb;
  --ir-hairline-soft: #e5e5e5;
  --ir-charcoal: #39393b;
  --ir-mute: #707072;
  --ir-success: #007d48;
  --ir-danger: #d30005;
  --ir-warning: #9a6700;
  --ir-ease: cubic-bezier(0.22, 1, 0.36, 1);

  height: 100vh;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
  background: var(--ir-canvas);
  color: var(--ir-ink);
  font-family: "Helvetica Now Text", "Helvetica Neue", Inter, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.ir-root[data-ir-theme="dark"] {
  --ir-ink: #ffffff;
  --ir-on-ink: #111111;
  --ir-canvas: #111111;
  --ir-cloud: #1f1f21;
  --ir-hairline: #39393b;
  --ir-hairline-soft: #2a2a2c;
  --ir-charcoal: #cacacb;
  --ir-mute: #9e9ea0;
  --ir-success: #1eaa52;
  --ir-danger: #ff5b61;
  --ir-warning: #e5ad36;
}

.ir-root *,
.ir-root *::before,
.ir-root *::after {
  box-sizing: border-box;
}

.ir-root button,
.ir-root input,
.ir-root select {
  font: inherit;
}

.ir-root button {
  cursor: pointer;
}

.ir-root button:disabled {
  cursor: not-allowed;
}

.ir-root :is(button, input, select, [role="button"]):focus-visible {
  outline: 2px solid var(--ir-ink);
  outline-offset: 3px;
}

.ir-shell {
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--ir-canvas);
}

.ir-header {
  position: relative;
  z-index: 40;
  min-height: 72px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--ir-hairline-soft);
  background: color-mix(in srgb, var(--ir-canvas) 92%, transparent);
  backdrop-filter: blur(18px);
}

.ir-header-inner {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 14px 28px;
}

.ir-header-left,
.ir-header-right,
.ir-inline {
  display: flex;
  align-items: center;
}

.ir-header-left,
.ir-header-right {
  gap: 12px;
}

.ir-status {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ir-status-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border-radius: 50%;
  background: var(--ir-mute);
}

.ir-status-dot.is-live {
  background: var(--ir-success);
  animation: ir-pulse 1.7s ease-in-out infinite;
}

.ir-header-title {
  max-width: 280px;
  overflow: hidden;
  color: var(--ir-ink);
  font-size: 15px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ir-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid var(--ir-hairline);
  border-radius: 999px;
  background: var(--ir-canvas);
  color: var(--ir-ink);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.ir-pill-muted {
  color: var(--ir-mute);
}

.ir-pill-danger {
  border-color: color-mix(in srgb, var(--ir-danger) 55%, transparent);
  color: var(--ir-danger);
}

.ir-pill-success {
  border-color: color-mix(in srgb, var(--ir-success) 55%, transparent);
  color: var(--ir-success);
}

.ir-timer {
  min-width: 110px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--ir-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: .04em;
}

.ir-timer.is-warning {
  color: var(--ir-warning);
}

.ir-timer.is-danger {
  color: var(--ir-danger);
  animation: ir-pulse 1.2s ease-in-out infinite;
}

.ir-btn {
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 500;
  transition:
    transform .2s var(--ir-ease),
    background-color .25s ease,
    color .25s ease,
    opacity .25s ease;
}

.ir-btn:hover:not(:disabled) {
  transform: translateY(-2px);
}

.ir-btn:active:not(:disabled) {
  transform: scale(.97);
}

.ir-btn:disabled {
  opacity: .42;
}

.ir-btn-primary {
  background: var(--ir-ink);
  color: var(--ir-on-ink);
}

.ir-btn-primary:hover:not(:disabled) {
  background: var(--ir-charcoal);
}

.ir-btn-secondary {
  background: var(--ir-cloud);
  color: var(--ir-ink);
}

.ir-btn-secondary:hover:not(:disabled) {
  background: var(--ir-hairline-soft);
}

.ir-btn-danger {
  background: var(--ir-danger);
  color: #ffffff;
}

.ir-btn-danger:hover:not(:disabled) {
  opacity: .84;
}

.ir-btn-icon {
  width: 40px;
  height: 40px;
  display: inline-grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--ir-ink);
  transition: background-color .25s ease, transform .2s var(--ir-ease);
}

.ir-btn-icon:hover {
  background: var(--ir-cloud);
  transform: translateY(-2px);
}

.ir-room {
  position: relative;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 1px;
  overflow: hidden;
  background: var(--ir-hairline-soft);
}

.ir-stage {
  position: relative;
  min-height: 0;
  overflow: hidden;
  background: #202021;
}

.ir-video-preview {
  position: absolute;
  top: 76px;
  right: 24px;
  z-index: 6;
  width: clamp(220px, 28vw, 360px);
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .32);
  background: #202021;
  box-shadow: 0 12px 32px rgba(0, 0, 0, .35);
}

.ir-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #202021;
}

.ir-video-placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: #202021;
  color: #ffffff;
}

.ir-video-placeholder-inner {
  width: 120px;
  height: 120px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, .22);
  border-radius: 50%;
  background: rgba(255, 255, 255, .08);
  color: #ffffff;
  font-size: 40px;
}

.ir-stage-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(to bottom, rgba(0, 0, 0, .48), transparent 28%),
    linear-gradient(to top, rgba(0, 0, 0, .70), transparent 45%);
}

.ir-stage-topbar {
  position: absolute;
  top: 20px;
  left: 24px;
  right: 24px;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.ir-stage-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 13px;
  border: 1px solid rgba(255, 255, 255, .24);
  border-radius: 999px;
  background: rgba(17, 17, 17, .58);
  color: #ffffff;
  font-size: 12px;
  backdrop-filter: blur(14px);
}

.ir-stage-label span {
  color: rgba(255, 255, 255, .66);
}

.ir-interviewer-card {
  position: absolute;
  top: 76px;
  left: 24px;
  z-index: 5;
  width: 230px;
  padding: 18px;
  border: 1px solid rgba(255, 255, 255, .22);
  background: rgba(17, 17, 17, .72);
  color: #ffffff;
  backdrop-filter: blur(16px);
}

.ir-interviewer-mark {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  margin-bottom: 16px;
  border: 1px solid rgba(255, 255, 255, .35);
  border-radius: 50%;
  color: #ffffff;
}

.ir-interviewer-name {
  font-size: 15px;
  font-weight: 500;
}

.ir-interviewer-state {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 7px;
  color: rgba(255, 255, 255, .62);
  font-size: 12px;
}

.ir-speaking-bars {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 17px;
  margin-top: 14px;
}

.ir-speaking-bar {
  width: 3px;
  border-radius: 999px;
  background: #ffffff;
  animation: ir-speaking 1s ease-in-out infinite;
}

.ir-speaking-bar:nth-child(1) { animation-delay: 0ms; }
.ir-speaking-bar:nth-child(2) { animation-delay: 120ms; }
.ir-speaking-bar:nth-child(3) { animation-delay: 240ms; }
.ir-speaking-bar:nth-child(4) { animation-delay: 360ms; }

.ir-message {
  position: absolute;
  left: 24px;
  right: 24px;
  bottom: 112px;
  z-index: 5;
  width: min(760px, calc(100% - 48px));
  margin: 0 auto;
  padding: 22px;
  border: 1px solid rgba(255, 255, 255, .2);
  background: rgba(17, 17, 17, .84);
  color: #ffffff;
  backdrop-filter: blur(18px);
}

.ir-message-header {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 9px;
  color: rgba(255, 255, 255, .62);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: .04em;
}

.ir-message p {
  margin: 0;
  font-size: 17px;
  line-height: 1.55;
}

.ir-transcript {
  position: absolute;
  top: 78px;
  left: 24px;
  z-index: 20;
  width: min(650px, calc(100% - 48px));
  padding: 18px;
  border: 1px solid rgba(255, 255, 255, .25);
  background: rgba(17, 17, 17, .88);
  color: #ffffff;
  backdrop-filter: blur(18px);
}

.ir-transcript-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
  color: #ffffff;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .04em;
}

.ir-transcript p {
  margin: 0;
  color: rgba(255, 255, 255, .88);
  font-size: 16px;
  line-height: 1.5;
}

.ir-controls {
  position: absolute;
  bottom: 24px;
  left: 50%;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px;
  border: 1px solid rgba(255, 255, 255, .18);
  border-radius: 999px;
  background: rgba(17, 17, 17, .86);
  transform: translateX(-50%);
  backdrop-filter: blur(18px);
}

.ir-control {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, .12);
  color: #ffffff;
  transition: background-color .25s ease, transform .2s var(--ir-ease);
}

.ir-control:hover {
  background: rgba(255, 255, 255, .22);
  transform: translateY(-2px);
}

.ir-control.is-off {
  background: rgba(211, 0, 5, .82);
}

.ir-control-end {
  margin-left: 5px;
  background: #d30005;
}

.ir-control-end:hover {
  background: #b40004;
}

.ir-action {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 19px;
  border: 0;
  border-radius: 999px;
  background: #ffffff;
  color: #111111;
  font-size: 13px;
  font-weight: 500;
  transition: transform .2s var(--ir-ease), opacity .25s ease;
}

.ir-action:hover {
  transform: translateY(-2px);
}

.ir-action-submit {
  background: var(--ir-success);
  color: #ffffff;
}

.ir-action-finish {
  background: #b98916;
  color: #ffffff;
}

.ir-sidebar {
  position: relative;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--ir-canvas);
}

.ir-sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--ir-hairline-soft);
}

.ir-sidebar-title {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 16px;
  font-weight: 500;
}

.ir-sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.ir-sidebar-section + .ir-sidebar-section {
  margin-top: 28px;
}

.ir-sidebar-label {
  margin-bottom: 10px;
  color: var(--ir-mute);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.ir-question-card {
  padding: 18px;
  border: 1px solid var(--ir-hairline-soft);
  background: var(--ir-cloud);
}

.ir-question-card p {
  margin: 0;
  font-size: 15px;
  line-height: 1.55;
}

.ir-question-card-empty {
  color: var(--ir-mute);
}

.ir-answer-draft {
  width: 100%;
  min-height: 132px;
  resize: vertical;
  padding: 12px;
  border: 1px solid var(--ir-hairline);
  border-radius: 8px;
  background: var(--ir-canvas);
  color: var(--ir-ink);
  font-size: 14px;
  line-height: 1.5;
}

.ir-answer-hint {
  margin-top: 8px;
  color: var(--ir-mute);
  font-size: 12px;
  line-height: 1.4;
}

.ir-confidence-track {
  height: 8px;
  margin-top: 10px;
  overflow: hidden;
  background: var(--ir-hairline-soft);
}

.ir-confidence-fill {
  height: 100%;
  background: var(--ir-success);
  transition: width .3s ease, background-color .3s ease;
}

.ir-countdown {
  min-width: 190px;
  display: grid;
  gap: 5px;
  padding: 9px 14px;
  border: 1px solid rgba(255, 255, 255, .18);
  border-radius: 18px;
  background: rgba(17, 17, 17, .86);
  color: #ffffff;
  font-size: 12px;
}

.ir-countdown-track {
  height: 4px;
  overflow: hidden;
  background: rgba(255, 255, 255, .22);
}

.ir-countdown-fill {
  height: 100%;
  background: #ffffff;
  transition: width 1s linear;
}

.ir-answer-clock {
  min-width: 190px;
  display: grid;
  gap: 5px;
  padding: 9px 14px;
  border: 1px solid rgba(255, 255, 255, .18);
  border-radius: 18px;
  background: rgba(17, 17, 17, .86);
  color: #ffffff;
  font-size: 12px;
}

.ir-answer-clock-label,
.ir-capture-status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ir-answer-clock-track {
  height: 4px;
  overflow: hidden;
  background: rgba(255, 255, 255, .22);
}

.ir-answer-clock-fill {
  height: 100%;
  background: #54d68b;
  transition: width .25s linear;
}

.ir-capture-status {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, .2);
  border-radius: 999px;
  color: #ffffff;
  font-size: 12px;
}

.ir-capture-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #aaa;
}

.ir-capture-dot.is-recording {
  background: #ff4545;
  box-shadow: 0 0 0 0 rgba(255, 69, 69, .65);
  animation: ir-recording-pulse 1.4s infinite;
}

@keyframes ir-recording-pulse {
  70% { box-shadow: 0 0 0 8px rgba(255, 69, 69, 0); }
  100% { box-shadow: 0 0 0 0 rgba(255, 69, 69, 0); }
}

.ir-metric-list {
  display: grid;
  gap: 8px;
}

.ir-metric {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid var(--ir-hairline-soft);
}

.ir-metric:last-child {
  border-bottom: 0;
}

.ir-metric-label {
  color: var(--ir-mute);
  font-size: 13px;
}

.ir-metric-value {
  color: var(--ir-ink);
  font-size: 14px;
  font-weight: 500;
}

.ir-progress {
  height: 5px;
  margin-top: 7px;
  overflow: hidden;
  background: var(--ir-hairline-soft);
}

.ir-progress-fill {
  height: 100%;
  background: var(--ir-ink);
  transition: width .45s var(--ir-ease);
}

.ir-overlay {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(17, 17, 17, .78);
  backdrop-filter: blur(10px);
}

.ir-ready-card {
  width: min(640px, 100%);
  padding: 42px;
  border: 1px solid rgba(255, 255, 255, .2);
  background: #ffffff;
  color: #111111;
  box-shadow: 0 24px 80px rgba(0, 0, 0, .3);
}

.ir-confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(0, 0, 0, .68);
  backdrop-filter: blur(8px);
}

.ir-confirm-card {
  width: min(440px, 100%);
  padding: 28px;
  border: 1px solid var(--ir-hairline-soft);
  background: var(--ir-canvas);
  color: var(--ir-ink);
  box-shadow: 0 24px 80px rgba(0, 0, 0, .35);
}

.ir-confirm-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  margin-bottom: 18px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ir-danger) 12%, var(--ir-canvas));
  color: var(--ir-danger);
}

.ir-confirm-card h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 500;
}

.ir-confirm-card p {
  margin: 10px 0 24px;
  color: var(--ir-mute);
  font-size: 14px;
  line-height: 1.55;
}

.ir-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.ir-confirm-button {
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid var(--ir-hairline);
  border-radius: 999px;
  background: transparent;
  color: var(--ir-ink);
  font-size: 13px;
  font-weight: 500;
}

.ir-confirm-button-danger {
  border-color: var(--ir-danger);
  background: var(--ir-danger);
  color: #ffffff;
}

.ir-confirm-button:disabled {
  opacity: .6;
}

.ir-root[data-ir-theme="dark"] .ir-ready-card {
  background: #1f1f21;
  color: #ffffff;
}

.ir-ready-mark {
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  margin-bottom: 22px;
  border-radius: 50%;
  background: var(--ir-ink);
  color: var(--ir-on-ink);
}

.ir-ready-card h1 {
  margin: 0;
  font-size: 32px;
  font-weight: 500;
  letter-spacing: -.03em;
}

.ir-ready-card > p {
  margin: 14px 0 24px;
  color: var(--ir-mute);
  line-height: 1.55;
}

.ir-error-text {
  color: var(--ir-danger) !important;
}

.ir-ready-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 28px;
}

.ir-ready-item {
  min-height: 90px;
  padding: 15px;
  background: var(--ir-cloud);
}

.ir-ready-item-label {
  color: var(--ir-mute);
  font-size: 11px;
  text-transform: uppercase;
}

.ir-ready-item-value {
  margin-top: 9px;
  overflow-wrap: anywhere;
  font-size: 15px;
  font-weight: 500;
}

.ir-code-overlay {
  position: absolute;
  inset: 18px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--ir-hairline);
  background: #151515;
  color: #ffffff;
  box-shadow: 0 24px 80px rgba(0, 0, 0, .35);
}

.ir-code-overlay.is-fullscreen {
  inset: 0;
}

.ir-code-header,
.ir-code-toolbar,
.ir-code-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 18px;
  border-bottom: 1px solid #353535;
  background: #1d1d1d;
}

.ir-code-toolbar {
  justify-content: flex-start;
  flex-wrap: wrap;
  border-bottom: 1px solid #353535;
}

.ir-code-footer {
  border-top: 1px solid #353535;
  border-bottom: 0;
}

.ir-code-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ir-code-title strong {
  display: block;
  font-size: 15px;
  font-weight: 500;
}

.ir-code-title span {
  display: block;
  margin-top: 3px;
  color: #a3a3a3;
  font-size: 12px;
}

.ir-code-body {
  min-height: 0;
  flex: 1;
  display: grid;
  grid-template-columns: 35% 65%;
}

.ir-code-problem {
  overflow-y: auto;
  padding: 22px;
  border-right: 1px solid #353535;
  background: #191919;
}

.ir-code-problem h3 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 500;
}

.ir-code-problem p {
  margin: 0;
  color: #d0d0d0;
  font-size: 14px;
  line-height: 1.6;
}

.ir-code-instructions {
  margin: 24px 0 0;
  padding-left: 18px;
  color: #a3a3a3;
  font-size: 13px;
  line-height: 1.7;
}

.ir-code-editor {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.ir-code-select {
  min-height: 38px;
  padding: 0 34px 0 12px;
  border: 1px solid #555555;
  border-radius: 999px;
  outline: none;
  appearance: none;
  background: #282828;
  color: #ffffff;
}

.ir-code-select-wrap {
  position: relative;
}

.ir-code-select-icon {
  position: absolute;
  top: 50%;
  right: 11px;
  pointer-events: none;
  transform: translateY(-50%);
}

.ir-code-output {
  max-height: 170px;
  overflow-y: auto;
  padding: 15px 18px;
  border-top: 1px solid #353535;
  background: #191919;
}

.ir-code-output pre {
  margin: 0;
  color: #7ee787;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.ir-notifications {
  position: fixed;
  top: 88px;
  right: 24px;
  z-index: 100;
  display: grid;
  gap: 8px;
  width: min(360px, calc(100vw - 32px));
}

.ir-notification {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 13px 15px;
  border: 1px solid var(--ir-hairline);
  background: var(--ir-canvas);
  color: var(--ir-ink);
  box-shadow: 0 12px 32px rgba(0, 0, 0, .16);
  animation: ir-slide-in .3s var(--ir-ease) both;
  font-size: 13px;
}

.ir-notification.success {
  border-color: color-mix(in srgb, var(--ir-success) 55%, transparent);
}

.ir-notification.error {
  border-color: color-mix(in srgb, var(--ir-danger) 55%, transparent);
}

.ir-notification.info {
  border-color: color-mix(in srgb, var(--ir-ink) 38%, transparent);
}

.ir-loading {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: var(--ir-canvas);
  color: var(--ir-ink);
}

.ir-loading-inner {
  text-align: center;
}

.ir-loading-mark {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  margin: 0 auto 20px;
  border: 1px solid var(--ir-hairline);
  border-radius: 50%;
}

.ir-loading h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 500;
}

.ir-loading p {
  margin: 8px 0 0;
  color: var(--ir-mute);
  font-size: 14px;
}

@keyframes ir-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: .42; }
}

@keyframes ir-speaking {
  0%, 100% { height: 5px; }
  50% { height: 17px; }
}

@keyframes ir-slide-in {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@media (max-width: 1100px) {
  .ir-room {
    grid-template-columns: minmax(0, 1fr) 300px;
  }

  .ir-interviewer-card {
    width: 200px;
  }
}

@media (max-width: 850px) {
  .ir-room {
    grid-template-columns: minmax(0, 1fr) minmax(250px, 36%);
    overflow: hidden;
  }

  .ir-stage {
    min-height: 0;
  }

  .ir-header-inner {
    padding: 12px 16px;
  }

  .ir-header-title {
    max-width: 150px;
  }

  .ir-header-left,
  .ir-header-right {
    gap: 7px;
  }

  .ir-interviewer-card {
    top: 72px;
    left: 16px;
    width: 185px;
    padding: 14px;
  }

  .ir-video-preview {
    top: 72px;
    right: 16px;
    width: clamp(180px, 34vw, 280px);
  }

  .ir-stage-topbar {
    left: 16px;
    right: 16px;
  }

  .ir-message {
    left: 16px;
    right: 16px;
    width: calc(100% - 32px);
  }

  .ir-transcript {
    left: 16px;
    width: calc(100% - 32px);
  }

  .ir-controls {
    max-width: calc(100% - 24px);
    overflow-x: auto;
  }
}

@media (max-width: 640px) {
  .ir-room {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(200px, 42%) minmax(0, 1fr);
  }

  .ir-room.is-ready {
    display: block;
  }

  .ir-room.is-ready .ir-stage {
    height: 100%;
  }

  .ir-room.is-ready .ir-sidebar {
    display: none;
  }

  .ir-header {
    min-height: auto;
  }

  .ir-header-inner {
    flex-wrap: wrap;
  }

  .ir-header-left {
    width: 100%;
    justify-content: space-between;
  }

  .ir-header-right {
    width: 100%;
    justify-content: space-between;
  }

  .ir-header-right > .ir-btn {
    flex: 1;
  }

  .ir-sidebar-header {
    padding: 10px 14px;
  }

  .ir-sidebar-content {
    overflow-y: auto;
    padding: 10px 12px;
  }

  .ir-sidebar-section:not(:first-child):not(.ir-confidence-section):not(.ir-answer-section) {
    display: none;
  }

  .ir-sidebar-label {
    margin-bottom: 6px;
  }

  .ir-question-card {
    padding: 12px;
  }

  .ir-interviewer-card {
    top: 54px;
    left: 12px;
    width: min(44%, 160px);
    padding: 12px;
  }

  .ir-video-preview {
    top: 54px;
    right: 12px;
    width: min(44vw, 180px);
  }

  .ir-message {
    bottom: 78px;
    padding: 12px;
  }

  .ir-message p {
    font-size: 13px;
  }

  .ir-controls {
    bottom: 8px;
    padding: 7px;
  }

  .ir-control {
    width: 40px;
    height: 40px;
  }

  .ir-action {
    padding: 0 13px;
    font-size: 12px;
  }

  .ir-ready-card {
    padding: 28px 20px;
  }

  .ir-overlay {
    align-items: start;
    overflow-y: auto;
    padding: 16px;
    -webkit-overflow-scrolling: touch;
  }

  .ir-ready-grid {
    grid-template-columns: 1fr;
  }

  .ir-code-overlay {
    inset: 0;
  }

  .ir-code-body {
    display: block;
    overflow-y: auto;
  }

  .ir-code-problem {
    max-height: 210px;
    border-right: 0;
    border-bottom: 1px solid #353535;
  }

  .ir-code-editor {
    min-height: 420px;
  }

  .ir-code-footer {
    flex-wrap: wrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ir-root *,
  .ir-root *::before,
  .ir-root *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;

const LANGUAGES = [
  {
    value: "javascript",
    label: "JavaScript",
    icon: "JS",
    starter: "// Write your solution here\\n\\n",
  },
  {
    value: "python",
    label: "Python",
    icon: "PY",
    starter: "# Write your solution here\\n\\n",
  },
  {
    value: "java",
    label: "Java",
    icon: "☕",
    starter:
      "class Solution {\\n  public static void main(String[] args) {\\n  }\\n}\\n",
  },
  {
    value: "cpp",
    label: "C++",
    icon: "C++",
    starter:
      "#include <iostream>\\n\\nint main() {\\n  return 0;\\n}\\n",
  },
  {
    value: "typescript",
    label: "TypeScript",
    icon: "TS",
    starter: "// Write your solution here\\n\\n",
  },
];

function getStarterCode(language) {
  return (
    LANGUAGES.find((item) => item.value === language)?.starter ||
    "// Write your solution here\n\n"
  );
}

function formatSeconds(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
}

function getTimerClass(timeRemaining, interview) {
  if (!interview) return "";

  const total = interview.duration * 60;
  const percentage = total > 0 ? (timeRemaining / total) * 100 : 100;

  if (percentage <= 25) return "is-danger";
  if (percentage <= 50) return "is-warning";
  return "";
}

const THINKING_TIME_SECONDS = 10;
const DEFAULT_ANSWER_TIME_SECONDS = 120;
function MetricRow({ label, value, progress, valueClass = "" }) {
  return (
    <div>
      <div className="ir-metric">
        <span className="ir-metric-label">{label}</span>
        <span className={`ir-metric-value ${valueClass}`}>{value}</span>
      </div>

      {typeof progress === "number" && (
        <div className="ir-progress">
          <div
            className="ir-progress-fill"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
}

const InterviewRoom = ({ initialStream = null }) => {
  const { interviewId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.profile);
  const { theme } = useContext(ThemeContext);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [interview, setInterview] = useState(null);
  const [session, setSession] = useState(null);
  const [socket, setSocket] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(null);

  const [interviewStarted, setInterviewStarted] = useState(false);
  const [sessionStatus, setSessionStatus] = useState("ready");
  const [lifecycleState, setLifecycleState] = useState("CREATED");
  const [interruptionPolicy, setInterruptionPolicy] = useState("practice");
  const [speechLanguage, setSpeechLanguage] = useState("en-US");
  const [isFullscreen, setIsFullscreen] = useState(
    Boolean(document.fullscreenElement),
  );
  const [fullscreenError, setFullscreenError] = useState("");
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentMessage, setCurrentMessage] = useState(
    "Loading interview...",
  );

  const [performanceMetrics, setPerformanceMetrics] = useState({
    questionsAnswered: 0,
    totalQuestions: 0,
  });

  const [timeRemaining, setTimeRemaining] = useState(0);
  const [deadlineAt, setDeadlineAt] = useState(null);
  const serverClockOffsetRef = useRef(0);
  const [isEnding, setIsEnding] = useState(false);
  const [showEndConfirmation, setShowEndConfirmation] = useState(false);
  const endingRef = useRef(false);
  const entryFullscreenRef = useRef(false);
  const fullscreenExitDuringStartRef = useRef(false);
  const finishInterviewRef = useRef(null);
  const historyGuardRef = useRef(false);
  const currentQuestionRef = useRef(null);
  const timerRef = useRef(null);

  const [stream, setStream] = useState(null);
  const streamRef = useRef(null);
  const mediaCleanupTimeoutRef = useRef(null);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const videoRef = useRef(null);

  const [isListening, setIsListening] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [interviewPhase, setInterviewPhase] = useState("idle");
  const [userTranscript, setUserTranscript] = useState("");
  const userTranscriptRef = useRef("");
  const [questionCountdown, setQuestionCountdown] = useState(null);
  const [answerSecondsRemaining, setAnswerSecondsRemaining] = useState(null);
  const [answerTimeLimit, setAnswerTimeLimit] = useState(
    DEFAULT_ANSWER_TIME_SECONDS,
  );
  const [speechRecognitionError, setSpeechRecognitionError] = useState("");
  const [isRestartingRecognition, setIsRestartingRecognition] = useState(false);
  const [waitingForNextQuestion, setWaitingForNextQuestion] = useState(false);
  const [confidenceScore, setConfidenceScore] = useState(100);
  const recognitionRef = useRef(null);
  const recognitionRestartTimeoutRef = useRef(null);
  const recognitionRestartAttemptsRef = useRef(0);
  const transcriptAccumulatorRef = useRef("");
  const shouldRestartRecognition = useRef(false);
  const startListeningRef = useRef(null);
  const autoListenIntervalRef = useRef(null);
  const answerTimerRef = useRef(null);
  const answerDeadlineRef = useRef(null);
  const submitDelayRef = useRef(null);
  const questionCountdownRef = useRef(null);
  const submitAnswerRef = useRef(null);

  const [showCodeEditor, setShowCodeEditor] = useState(false);
  const [code, setCode] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  // Keep codeLanguage in a ref so the socket's handleAIMessage closure can read
  // the latest value without having codeLanguage in the socket effect's deps
  // (which would tear down and reconnect the socket on every language change).
  const codeLanguageRef = useRef("javascript");
  const [codeOutput, setCodeOutput] = useState("");
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [isCodeFullscreen, setIsCodeFullscreen] = useState(false);

  const [notifications, setNotifications] = useState([]);

  const currentAudioRef = useRef(null);
  const currentAudioUrlRef = useRef(null);
  const audioQueueRef = useRef([]);
  const audioQueueRunningRef = useRef(false);
  const processAudioQueueRef = useRef(null);
  const lastQuestionAudioRef = useRef(null);
  const questionStartTimeRef = useRef(null);
  const answerSubmissionRef = useRef(false);
  const pendingAnswerSubmitRef = useRef(false);
  const submissionIdRef = useRef("");
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const initializationRequestRef = useRef(0);
  const releaseCurrentAudio = useCallback((audio = currentAudioRef.current) => {
    if (!audio || currentAudioRef.current !== audio) return;

    audio.pause();
    audio.onended = null;
    audio.onerror = null;
    currentAudioRef.current = null;

    if (currentAudioUrlRef.current) {
      URL.revokeObjectURL(currentAudioUrlRef.current);
      currentAudioUrlRef.current = null;
    }
  }, []);

  const scheduleAutoListen = useCallback(() => {
    window.clearInterval(autoListenIntervalRef.current);
    questionCountdownRef.current = THINKING_TIME_SECONDS;
    setQuestionCountdown(THINKING_TIME_SECONDS);
    setAnswerSecondsRemaining(null);
    autoListenIntervalRef.current = window.setInterval(() => {
      const remaining = Math.max(0, (questionCountdownRef.current ?? 1) - 1);
      questionCountdownRef.current = remaining;

      if (remaining <= 0) {
        window.clearInterval(autoListenIntervalRef.current);
        autoListenIntervalRef.current = null;
        questionCountdownRef.current = null;
        setQuestionCountdown(null);

        const activeQuestion = currentQuestionRef.current;
        if (activeQuestion && !activeQuestion.requiresCode) {
          const timeLimit = Math.max(
            15,
            Number(activeQuestion.answerTimeLimitSeconds) ||
              DEFAULT_ANSWER_TIME_SECONDS,
          );
          if (!answerDeadlineRef.current) {
            answerDeadlineRef.current = Date.now() + timeLimit * 1000;
          }
          setAnswerTimeLimit(timeLimit);
          setAnswerSecondsRemaining(
            Math.max(
              0,
              Math.ceil((answerDeadlineRef.current - Date.now()) / 1000),
            ),
          );
          setInterviewPhase("answering");
          if (socketRef.current?.connected && session?._id) {
            socketRef.current.emit("answer-phase-started", {
              sessionId: session._id,
              interviewId,
              questionIndex: activeQuestion.questionIndex,
            });
          }
          if (!userTranscriptRef.current.trim()) {
            startListeningRef.current?.();
          }
        }
        return;
      }

      setQuestionCountdown(remaining);
    }, 1000);
  }, []);

  const socketUrl =
    import.meta.env.VITE_BASE_URL || "http://localhost:5000";

  const themeValue = theme === "dark" ? "dark" : "light";

  const addNotification = useCallback((message, type = "info") => {
    const id = Date.now();

    setNotifications((previous) => [
      ...previous,
      {
        id,
        message,
        type,
      },
    ]);

    window.setTimeout(() => {
      setNotifications((previous) =>
        previous.filter((notification) => notification.id !== id),
      );
    }, 3200);
  }, []);

  const stopListening = useCallback(() => {
    shouldRestartRecognition.current = false;
    window.clearTimeout(recognitionRestartTimeoutRef.current);
    recognitionRestartTimeoutRef.current = null;
    setIsRestartingRecognition(false);

    try {
      recognitionRef.current?.stop();
    } catch {
      // Recognition may already be stopped.
    }

    setIsListening(false);
  }, []);

  const stopAllMedia = useCallback(() => {
    window.clearInterval(autoListenIntervalRef.current);
    autoListenIntervalRef.current = null;
    window.clearInterval(answerTimerRef.current);
    answerTimerRef.current = null;
    window.clearTimeout(submitDelayRef.current);
    submitDelayRef.current = null;
    pendingAnswerSubmitRef.current = false;
    questionCountdownRef.current = null;
    answerDeadlineRef.current = null;
    window.clearTimeout(recognitionRestartTimeoutRef.current);
    recognitionRestartTimeoutRef.current = null;
    audioQueueRef.current = [];

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Recognition may already be stopped.
      }
    }

    releaseCurrentAudio();

    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, [releaseCurrentAudio]);

  const disconnectSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setSocket(null);
    }
  }, []);

  const cleanup = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    stopAllMedia();
    disconnectSocket();
  }, [disconnectSocket, stopAllMedia]);

  const finishInterview = useCallback(
    async () => {
      if (endingRef.current || !session) return;

      endingRef.current = true;
      setIsEnding(true);
      setShowEndConfirmation(false);
      stopListening();

      const completeOverHttp = async () => {
        try {
          await completeInterview(interviewId, token);
          setSessionStatus("completed");
          cleanup();
          if (document.fullscreenElement) {
            await document.exitFullscreen().catch((error) => {
              console.warn("Could not exit interview fullscreen:", error);
            });
          }
          navigate(`/results/${interviewId}`);
        } catch (error) {
          console.error("Failed to complete interview:", error);
          endingRef.current = false;
          setIsEnding(false);
          addNotification(
            error.response?.data?.message ||
              "Could not complete the interview. Please try again.",
            "error",
          );
        }
      };

      if (!socket?.connected) {
        await completeOverHttp();
        return;
      }

      socket.timeout(15000).emit(
        "end-interview",
        { sessionId: session._id, interviewId },
        (timeoutError, result) => {
          if (timeoutError || !result?.success) {
            void completeOverHttp();
            return;
          }

          setSessionStatus("completed");
          cleanup();
          if (document.fullscreenElement) {
            document.exitFullscreen().catch((error) => {
              console.warn("Could not exit interview fullscreen:", error);
            });
          }
          navigate(`/results/${interviewId}`);
        },
      );
    },
    [
      addNotification,
      cleanup,
      interviewId,
      navigate,
      session,
      socket,
      stopListening,
      token,
    ],
  );

  useEffect(() => {
    finishInterviewRef.current = finishInterview;
  }, [finishInterview]);

  useEffect(() => {
    if (
      sessionStatus === "active" &&
      interruptionPolicy === "assessment" &&
      (fullscreenExitDuringStartRef.current ||
        !document.fullscreenElement ||
        document.visibilityState === "hidden")
    ) {
      void finishInterview();
    }
  }, [finishInterview, interruptionPolicy, sessionStatus]);

  useEffect(() => {
    const emitInterruption = (eventType, details = {}) => {
      if (socketRef.current?.connected && session?._id) {
        socketRef.current.emit("interruption-event", {
          sessionId: session._id,
          interviewId,
          eventType,
          details,
        });
      }
    };

    const handleFullscreenChange = () => {
      const fullscreenActive = Boolean(document.fullscreenElement);
      setIsFullscreen(fullscreenActive);

      if (entryFullscreenRef.current && !fullscreenActive) {
        fullscreenExitDuringStartRef.current = true;
      }

      if (sessionStatus === "active") {
        emitInterruption(
          fullscreenActive ? "fullscreen_restored" : "fullscreen_exit",
        );
        if (!fullscreenActive) {
          if (interruptionPolicy === "assessment") {
            void finishInterview();
          } else {
            addNotification(
              "Fullscreen exited (Practice mode: session remains active). You can continue or re-enter fullscreen.",
              "info",
            );
          }
        }
      }
    };

    const handleVisibilityChange = () => {
      if (sessionStatus !== "active") return;
      const hidden = document.visibilityState === "hidden";
      emitInterruption(hidden ? "tab_hidden" : "tab_visible");
      if (hidden && interruptionPolicy === "assessment") {
        void finishInterview();
      }
    };

    const handlePageExit = () => {
      if (sessionStatus !== "active" || endingRef.current || !session) return;
      emitInterruption("window_blur", { reason: "pagehide" });
      if (interruptionPolicy !== "assessment") return;

      endingRef.current = true;
      const activeSocket = socketRef.current;
      if (activeSocket?.connected) {
        activeSocket.emit("end-interview", {
          sessionId: session._id,
          interviewId,
        });
        return;
      }

      if (token) {
        window.fetch(`${BASE_URL}/ai/complete-interview`, {
          method: "POST",
          keepalive: true,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ interviewId }),
        }).catch((error) => {
          console.error("Could not submit interview during page close:", error);
        });
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageExit);
    window.addEventListener("beforeunload", handlePageExit);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageExit);
      window.removeEventListener("beforeunload", handlePageExit);
    };
  }, [
    addNotification,
    finishInterview,
    interruptionPolicy,
    interviewId,
    session,
    sessionStatus,
    token,
  ]);

  useEffect(() => {
    if (sessionStatus !== "active") return undefined;

    const handleBackNavigation = () => {
      window.history.pushState({ interviewActive: true }, "", window.location.href);
      void finishInterviewRef.current?.();
    };

    if (!historyGuardRef.current) {
      window.history.pushState(
        { interviewActive: true },
        "",
        window.location.href,
      );
      historyGuardRef.current = true;
    }

    window.addEventListener("popstate", handleBackNavigation);
    return () => {
      window.removeEventListener("popstate", handleBackNavigation);
    };
  }, [sessionStatus]);

  const handleTimeUp = useCallback(() => {
    addNotification("Time is up. Ending interview...", "info");
    void finishInterview();
  }, [addNotification, finishInterview]);

  const initializeInterview = useCallback(async () => {
    const requestId = initializationRequestRef.current + 1;
    initializationRequestRef.current = requestId;

    try {
      setLoading(true);
      setLoadError("");
      const interviewData = await getInterviewById(interviewId, token);
      if (requestId !== initializationRequestRef.current) return;
      if (!interviewData) {
        throw new Error("Interview details were not returned by the server.");
      }

      const config = interviewData.config || {};
      const normalizedInterview = {
        ...interviewData,
        role:
          interviewData.role ||
          config.subDomain ||
          config.domain ||
          "Software Engineer",
        difficulty: interviewData.difficulty || config.difficulty || "medium",
        duration: Number(interviewData.duration ?? config.duration) || 30,
        targetCompany:
          interviewData.targetCompany || config.targetCompany || "",
      };

      setInterview(normalizedInterview);
      setInterruptionPolicy(config.mode === "assessment" ? "assessment" : "practice");
      const durationSeconds = normalizedInterview.duration * 60;
      const remainingSeconds = durationSeconds;
      setTimeRemaining(remainingSeconds);

      const averageMinutesPerQuestion =
        normalizedInterview.difficulty === "easy"
          ? 2.5
          : normalizedInterview.difficulty === "hard"
            ? 3.5
            : 3;
      const estimatedQuestionCount = Math.max(
        1,
        Math.floor(normalizedInterview.duration / averageMinutesPerQuestion),
      );
      const totalQuestions =
        interviewData.rounds?.reduce(
          (count, round) => count + (round.questions?.length || 0),
          0,
        ) || estimatedQuestionCount;

      setPerformanceMetrics((previous) => ({
        ...previous,
        totalQuestions,
      }));

      if (interviewData.status === "completed") {
        navigate(`/results/${interviewId}`, { replace: true });
        return;
      }

      if (interviewData.status === "in-progress") {
        const sessionData = await getInterviewSession(interviewId, token);
        if (requestId !== initializationRequestRef.current) return;
        if (!sessionData) {
          throw new Error("The active interview session could not be restored.");
        }

        setSession(sessionData);
        setInterviewStarted(true);
        setSessionStatus("active");
        if (sessionData.lifecycleState) {
          setLifecycleState(sessionData.lifecycleState);
        }
        if (sessionData.interruptionPolicy) {
          setInterruptionPolicy(sessionData.interruptionPolicy);
        }
        const serverTimeMs = Date.parse(sessionData.serverTime);
        const deadlineMs = Date.parse(sessionData.deadlineAt);
        if (Number.isFinite(serverTimeMs)) {
          serverClockOffsetRef.current = serverTimeMs - Date.now();
        }
        if (Number.isFinite(deadlineMs)) {
          setDeadlineAt(deadlineMs);
          const synchronizedRemaining = Math.max(
            0,
            Math.ceil(
              (deadlineMs -
                (Number.isFinite(serverTimeMs)
                  ? serverTimeMs
                  : Date.now() + serverClockOffsetRef.current)) /
                1000,
            ),
          );
          setTimeRemaining(synchronizedRemaining);
        }

        if (sessionData.conversation?.length) {
          const lastMessage =
            sessionData.conversation[sessionData.conversation.length - 1];

          setCurrentMessage(
            lastMessage.content || "Interview in progress...",
          );
        }

        setPerformanceMetrics((previous) => ({
          ...previous,
          questionsAnswered: sessionData.questionEvaluations?.length || 0,
        }));
      } else {
        setCurrentMessage(
          "Ready to start? Begin when you are prepared.",
        );
      }

      setLoading(false);
    } catch (error) {
      if (requestId !== initializationRequestRef.current) return;

      console.error("Interview initialization failed:", error);
      setLoading(false);
      setLoadError(
        error.response?.data?.message ||
          error.message ||
          "Failed to load interview.",
      );
      addNotification(
        "Failed to load interview. Check your connection and retry.",
        "error",
      );
    }
  }, [
    addNotification,
    interviewId,
    navigate,
    token,
  ]);

  useEffect(() => {
    void initializeInterview();

    return () => {
      initializationRequestRef.current += 1;
      cleanup();
    };
  }, [cleanup, initializeInterview]);

  useEffect(() => {
    let mounted = true;
    if (mediaCleanupTimeoutRef.current) {
      window.clearTimeout(mediaCleanupTimeoutRef.current);
      mediaCleanupTimeoutRef.current = null;
    }

    const setupMedia = async () => {
      try {
        let localStream = initialStream;
        const hasLiveTracks = (candidateStream) =>
          candidateStream
            ?.getTracks()
            .some((track) => track.readyState === "live");

        if (!hasLiveTracks(localStream)) {
          const cameraConsentGranted =
            localStorage.getItem("intervyo-camera-consent") === "granted";
          localStream = await navigator.mediaDevices.getUserMedia({
            video: cameraConsentGranted
              ? {
                  width: { ideal: 1280 },
                  height: { ideal: 720 },
                }
              : false,
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
            },
          });
        }

        if (!mounted) {
          if (localStream !== initialStream) {
            localStream.getTracks().forEach((track) => track.stop());
          }
          return;
        }

        setStream(localStream);
        streamRef.current = localStream;
        setIsVideoOn(localStream.getVideoTracks()[0]?.enabled ?? false);
        setIsAudioOn(localStream.getAudioTracks()[0]?.enabled ?? false);
      } catch (error) {
        console.error("Media access failed:", error);
        addNotification(
          "Camera and microphone access was not granted.",
          "error",
        );
      }
    };

    setupMedia();

    return () => {
      mounted = false;
      mediaCleanupTimeoutRef.current = window.setTimeout(() => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        mediaCleanupTimeoutRef.current = null;
      }, 0);
    };
  }, [addNotification, initialStream]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return undefined;

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    video.play().catch((error) => {
      console.error("Could not start candidate video preview:", error);
      addNotification("Could not display your camera preview.", "error");
    });

    return () => {
      if (video.srcObject === stream) {
        video.srcObject = null;
      }
    };
  }, [addNotification, loading, stream]);

  useEffect(() => {
    currentQuestionRef.current = currentQuestion;
  }, [currentQuestion]);

  useEffect(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (sessionStatus !== "active" || !deadlineAt) {
      return undefined;
    }

    timerRef.current = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (deadlineAt - (Date.now() + serverClockOffsetRef.current)) / 1000,
        ),
      );
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
        handleTimeUp();
      }
    }, 1000);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [deadlineAt, handleTimeUp, sessionStatus]);

  useEffect(() => {
    if (sessionStatus !== "active" || interviewPhase !== "answering") {
      if (answerTimerRef.current) {
        window.clearInterval(answerTimerRef.current);
        answerTimerRef.current = null;
      }
      return undefined;
    }

    answerTimerRef.current = window.setInterval(() => {
      if (!answerDeadlineRef.current) return;
      const remaining = Math.max(
        0,
        Math.ceil((answerDeadlineRef.current - Date.now()) / 1000),
      );
      setAnswerSecondsRemaining(remaining);

      if (remaining === 0) {
        window.clearInterval(answerTimerRef.current);
        answerTimerRef.current = null;
        stopListening();
        pendingAnswerSubmitRef.current = true;
        setInterviewPhase("submitting");
        submitDelayRef.current = window.setTimeout(() => {
          submitDelayRef.current = null;
          if (pendingAnswerSubmitRef.current) submitAnswerRef.current?.();
        }, 350);
      }
    }, 250);

    return () => {
      if (answerTimerRef.current) {
        window.clearInterval(answerTimerRef.current);
        answerTimerRef.current = null;
      }
    };
  }, [interviewPhase, sessionStatus, stopListening]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn("Speech recognition is not supported.");
      return undefined;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechLanguage || "en-US";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setIsRestartingRecognition(false);
      setSpeechRecognitionError("");
      recognitionRestartAttemptsRef.current = 0;
    };

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index += 1
      ) {
        const transcript = event.results[index][0].transcript;

        if (event.results[index].isFinal) {
          finalText += `${transcript} `;
        } else {
          interim += transcript;
        }
      }

      if (finalText) {
        transcriptAccumulatorRef.current += finalText;
      }

      setUserTranscript(
        `${transcriptAccumulatorRef.current}${interim}`,
      );
      userTranscriptRef.current =
        `${transcriptAccumulatorRef.current}${interim}`;
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed" ||
        event.error === "audio-capture"
      ) {
        const message =
          event.error === "audio-capture"
            ? "The microphone is unavailable. Check that it is connected and not being used exclusively by another app."
            : "Microphone access was denied. Allow microphone access in your browser and retry.";
        setSpeechRecognitionError(message);
        addNotification(message, "error");
        shouldRestartRecognition.current = false;
        setIsListening(false);
        setIsRestartingRecognition(false);
      }
    };

    recognition.onend = () => {
      if (shouldRestartRecognition.current) {
        setIsRestartingRecognition(true);
        recognitionRestartTimeoutRef.current = window.setTimeout(() => {
          if (!shouldRestartRecognition.current) return;

          try {
            recognitionRestartAttemptsRef.current += 1;
            recognition.start();
          } catch (error) {
            if (recognitionRestartAttemptsRef.current < 8) {
              recognitionRestartTimeoutRef.current = window.setTimeout(
                () => recognition.onend?.(),
                Math.min(250 * recognitionRestartAttemptsRef.current, 1500),
              );
              return;
            }

            console.error("Could not resume speech recognition:", error);
            shouldRestartRecognition.current = false;
            setIsListening(false);
            setIsRestartingRecognition(false);
            setSpeechRecognitionError(
              "Speech recognition stopped. Retry the microphone or type your answer.",
            );
          }
        }, 250);
      } else {
        setIsListening(false);
        setIsRestartingRecognition(false);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      shouldRestartRecognition.current = false;

      try {
        recognition.abort();
      } catch {
        // Recognition may already be stopped.
      }
      window.clearTimeout(recognitionRestartTimeoutRef.current);
    };
  }, [addNotification, stopListening]);

  const speakText = useCallback((text, onComplete) => {
    if (!window.speechSynthesis || !text) {
      setAiSpeaking(false);
      onComplete?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.rate = 0.86;
    utterance.pitch = 1;
    utterance.lang = speechLanguage || "en-US";
    const langPrefix = (speechLanguage || "en-US").split("-")[0].toLowerCase();
    const matchedVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang?.toLowerCase().startsWith(langPrefix));
    if (matchedVoice) utterance.voice = matchedVoice;

    window.speechSynthesis.cancel();

    utterance.onend = () => {
      setAiSpeaking(false);
      onComplete?.();
    };
    utterance.onerror = () => {
      setAiSpeaking(false);
      onComplete?.();
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  const playAudioFromBase64 = useCallback((base64Data) => {
    return new Promise((resolve, reject) => {
      let audio;
      try {
        const byteCharacters = window.atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);

        for (let index = 0; index < byteCharacters.length; index += 1) {
          byteNumbers[index] = byteCharacters.charCodeAt(index);
        }

        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "audio/mpeg" });
        const url = URL.createObjectURL(blob);
        audio = new Audio(url);
        audio.preload = "auto";
        audio.volume = 1;
        audio.playbackRate = 0.9;

        releaseCurrentAudio();
        currentAudioRef.current = audio;
        currentAudioUrlRef.current = url;

        audio.onended = () => {
          setAiSpeaking(false);
          releaseCurrentAudio(audio);
          resolve();
        };

        audio.onerror = () => {
          setAiSpeaking(false);
          releaseCurrentAudio(audio);
          reject(new Error("Audio playback failed."));
        };

        audio.play().catch((error) => {
          releaseCurrentAudio(audio);
          reject(error);
        });
      } catch (error) {
        if (audio) releaseCurrentAudio(audio);
        reject(error);
      }
    });
  }, [releaseCurrentAudio]);

  const processAudioQueue = useCallback(() => {
    if (audioQueueRunningRef.current) return;

    audioQueueRunningRef.current = true;
    void (async () => {
      try {
        while (audioQueueRef.current.length) {
          const data = audioQueueRef.current.shift();
          if (!data) continue;

          setAiSpeaking(true);
          if (data.type === "question") setInterviewPhase("speaking");
          try {
            if (data.hasAudio && data.audioBase64) {
              await playAudioFromBase64(data.audioBase64);
            } else {
              await new Promise((resolve) => speakText(data.message, resolve));
            }
          } catch (error) {
            console.warn("Interviewer audio playback failed; using speech synthesis.", error);
            await new Promise((resolve) => speakText(data.message, resolve));
          }

          if (data.type === "question" && !data.requiresCode) {
            scheduleAutoListen();
          } else if (data.type === "question") {
            setInterviewPhase("answering");
          }
        }
      } finally {
        audioQueueRunningRef.current = false;
        if (audioQueueRef.current.length) {
          processAudioQueueRef.current?.();
        } else if (!currentAudioRef.current) {
          setAiSpeaking(false);
        }
      }
    })();
  }, [playAudioFromBase64, scheduleAutoListen, speakText]);

  useEffect(() => {
    processAudioQueueRef.current = processAudioQueue;
    return () => {
      processAudioQueueRef.current = null;
    };
  }, [processAudioQueue]);

  const handleAIMessage = useCallback(
    (data) => {
      if (data.type === "feedback" || data.type === "code-review") {
        return;
      }

      setCurrentMessage(data.message);

      if (data.type === "question") {
        window.clearInterval(autoListenIntervalRef.current);
        autoListenIntervalRef.current = null;
        window.clearInterval(answerTimerRef.current);
        answerTimerRef.current = null;
        answerDeadlineRef.current = null;
        questionCountdownRef.current = null;
        setQuestionCountdown(null);
        setAnswerSecondsRemaining(null);
        setSpeechRecognitionError("");
        setInterviewPhase(data.requiresCode ? "coding" : "speaking");
        setWaitingForNextQuestion(false);
        const nextQuestion = {
          message: data.message,
          type: data.questionType,
          requiresCode: data.requiresCode,
          questionIndex: data.questionIndex,
          codingChallenge: data.codingChallenge || null,
          answerTimeLimitSeconds:
            data.answerTimeLimitSeconds || DEFAULT_ANSWER_TIME_SECONDS,
        };
        const sameQuestion =
          currentQuestionRef.current?.questionIndex ===
            nextQuestion.questionIndex &&
          currentQuestionRef.current?.message === nextQuestion.message;
        currentQuestionRef.current = nextQuestion;
        setCurrentQuestion(nextQuestion);
        lastQuestionAudioRef.current = data;
        if (data.questionTiming?.answerDeadlineAt) {
          const parsedAnswerDeadline = Date.parse(
            data.questionTiming.answerDeadlineAt,
          );
          if (Number.isFinite(parsedAnswerDeadline)) {
            answerDeadlineRef.current =
              parsedAnswerDeadline - serverClockOffsetRef.current;
          }
        }

        questionStartTimeRef.current = Date.now();
        if (!sameQuestion) {
          setUserTranscript("");
          userTranscriptRef.current = "";
          transcriptAccumulatorRef.current = "";
          submissionIdRef.current = "";
        }

        if (data.requiresCode) {
          const configuredLanguages =
            data.codingChallenge?.supportedLanguages || [];
          const initialLanguage = configuredLanguages.includes(
            codeLanguageRef.current,
          )
            ? codeLanguageRef.current
            : configuredLanguages[0] || codeLanguageRef.current;
          codeLanguageRef.current = initialLanguage;
          setCodeLanguage(initialLanguage);
          setTimeout(() => {
            setShowCodeEditor(true);
            setCode(
              data.codingChallenge?.starterCode?.[initialLanguage] ||
                getStarterCode(initialLanguage),
            );
          }, 1200);
        }
      }

      audioQueueRef.current.push(data);
      processAudioQueue();
    },
    // codeLanguage intentionally excluded — reads via codeLanguageRef instead
    [processAudioQueue],
  );

  useEffect(() => {
    if (!session || !interviewStarted) return undefined;

    const newSocket = io(socketUrl, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      auth: { token },
    });

    newSocket.on("connect", () => {
      setSocketConnected(true);

      newSocket.emit("join-room", {
        roomId: interviewId,
        userId: session.userId,
      });

      window.setTimeout(() => {
        newSocket.emit("candidate-ready", {
          sessionId: session._id,
          interviewId,
        });
      }, 800);
    });

    newSocket.on("disconnect", () => {
      setSocketConnected(false);
    });

    newSocket.io.on("reconnect_failed", () => {
      setSocketConnected(false);
      addNotification(
        "Could not reconnect to the interview server. Try reconnecting from the room controls.",
        "error",
      );
    });

    newSocket.on("ai-message", handleAIMessage);

    newSocket.on("interview-state", (state) => {
      if (state.lifecycleState) {
        setLifecycleState(state.lifecycleState);
      }
      if (state.interruptionPolicy) {
        setInterruptionPolicy(state.interruptionPolicy);
      }
      const serverTimeMs = Date.parse(state.serverTime);
      const deadlineMs = Date.parse(state.deadlineAt);
      if (Number.isFinite(serverTimeMs)) {
        serverClockOffsetRef.current = serverTimeMs - Date.now();
      }
      if (Number.isFinite(deadlineMs)) {
        setDeadlineAt(deadlineMs);
        const remaining = Math.max(
          0,
          Math.ceil(
            (deadlineMs -
              (Number.isFinite(serverTimeMs)
                ? serverTimeMs
                : Date.now() + serverClockOffsetRef.current)) /
              1000,
          ),
        );
        setTimeRemaining(remaining);
      }
      if (state.currentQuestionState?.answerDeadlineAt) {
        const qDeadlineMs = Date.parse(
          state.currentQuestionState.answerDeadlineAt,
        );
        if (Number.isFinite(qDeadlineMs)) {
          const localQDeadline = qDeadlineMs - serverClockOffsetRef.current;
          answerDeadlineRef.current = localQDeadline;
          const qRemaining = Math.max(
            0,
            Math.ceil((localQDeadline - Date.now()) / 1000),
          );
          setAnswerSecondsRemaining(qRemaining);
        }
      }
    });

    newSocket.on("ai-status", (data) => {
      setCurrentMessage(data.message);
    });

    newSocket.on("performance-update", (data) => {
      setPerformanceMetrics((previous) => ({
        ...previous,
        questionsAnswered: data.questionsAnswered ?? previous.questionsAnswered,
      }));
    });

    newSocket.on("gamification-update", (data) => {
      if (data.xpEarned > 0) {
        addNotification(`+${data.xpEarned} XP earned`, "success");
      }

      if (data.newBadges?.length) {
        data.newBadges.forEach((badge) => {
          addNotification(`Badge unlocked: ${badge.name}`, "success");
        });
      }
    });

    newSocket.on("interview-ended", () => {
      endingRef.current = true;
      setIsEnding(true);
      setSessionStatus("completed");
      cleanup();

      addNotification(
        "Interview completed. Redirecting to results...",
        "success",
      );

      window.setTimeout(() => {
        navigate(`/results/${interviewId}`);
      }, 1800);
    });

    newSocket.on("error", (error) => {
      addNotification(
        error?.message || "A connection error occurred.",
        "error",
      );
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      if (socketRef.current === newSocket) {
        socketRef.current = null;
      }
    };
  }, [
    addNotification,
    cleanup,
    handleAIMessage,
    interviewId,
    interviewStarted,
    navigate,
    session,
    socketUrl,
    token,
  ]);

  const handleStartInterview = async () => {
    // Prevent double-clicks while start is already in flight
    if (loading) return;

    try {
      if (!document.fullscreenElement) {
        if (!document.documentElement.requestFullscreen) {
          setFullscreenError(
            "Fullscreen is not supported in this browser. Use a supported desktop browser to start.",
          );
          return;
        }

        setFullscreenError("");
        fullscreenExitDuringStartRef.current = false;
        await document.documentElement.requestFullscreen();
      }

      if (!document.fullscreenElement) {
        setFullscreenError(
          "Fullscreen is required to start the interview. Allow fullscreen access and try again.",
        );
        return;
      }

      entryFullscreenRef.current = true;
      setIsFullscreen(true);
      setFullscreenError("");

      // startInterview() in aiInterviewApi already calls setLoading(true/false)
      // internally. We don't call setLoading(true) here to avoid the double-set
      // that was causing a flicker of the loading screen.
      const result = await startInterview(interviewId, setLoading, token);

      if (!result || !result.session) {
        throw new Error("Server did not return a valid session");
      }

      if (result.quota && user) {
        dispatch(
          setUser({
            ...user,
            subscription: {
              ...user.subscription,
              plan: result.quota.plan,
              interviewsLimit: result.quota.limit,
              interviewsRemaining: result.quota.remaining,
              quotaResetAt: result.quota.resetAt,
            },
          }),
        );
      }

      setSession(result.session);
      if (
        fullscreenExitDuringStartRef.current ||
        !document.fullscreenElement ||
        document.visibilityState === "hidden"
      ) {
        setInterviewStarted(true);
        setSessionStatus("active");
        return;
      }
      setInterviewStarted(true);
      setSessionStatus("active");
      setPerformanceMetrics((previous) => ({
        ...previous,
        totalQuestions: result.totalQuestions || previous.totalQuestions,
      }));
      const serverTimeMs = Date.parse(result.serverTime);
      const responseDeadline = Date.parse(result.deadlineAt);
      if (Number.isFinite(serverTimeMs)) {
        serverClockOffsetRef.current = serverTimeMs - Date.now();
      }
      if (Number.isFinite(responseDeadline)) {
        setDeadlineAt(responseDeadline);
      }
      const initialTime = Number.isFinite(Number(result.timeRemaining))
        ? Number(result.timeRemaining)
        : (interview?.duration || 30) * 60;
      setTimeRemaining(initialTime);
      // Ensure loading is cleared after a successful start
      setLoading(false);

      addNotification("Interview started. Good luck.", "success");
    } catch (error) {
      console.error("Failed to start interview:", error);
      addNotification(
        error.response?.data?.message ||
          (document.fullscreenElement
            ? "Failed to start interview. Please try again."
            : "Fullscreen is required to start the interview."),
        "error",
      );
      if (!document.fullscreenElement) {
        setFullscreenError(
          "Fullscreen is required to start the interview. Allow fullscreen access and try again.",
        );
      }
      setLoading(false);
    }
  };

  const startListening = useCallback(() => {
    if (
      !currentQuestion ||
      isListening ||
      aiSpeaking ||
      !isAudioOn
    ) {
      return;
    }

    if (!recognitionRef.current) {
      addNotification(
        "Speech recognition is not available in this browser.",
        "error",
      );
      return;
    }

    try {
      transcriptAccumulatorRef.current = userTranscriptRef.current;
      setUserTranscript(userTranscriptRef.current);
      setSpeechRecognitionError("");
      recognitionRestartAttemptsRef.current = 0;
      window.clearTimeout(recognitionRestartTimeoutRef.current);
      recognitionRestartTimeoutRef.current = null;
      shouldRestartRecognition.current = true;
      recognitionRef.current.start();
    } catch (error) {
      console.error("Failed to start recognition:", error);
      shouldRestartRecognition.current = false;
      setIsListening(false);
      setIsRestartingRecognition(false);
      const message =
        "Unable to start speech recognition. Check microphone permissions or type your answer instead.";
      setSpeechRecognitionError(message);
      addNotification(message, "error");
    }
  }, [
    addNotification,
    aiSpeaking,
    currentQuestion,
    isAudioOn,
    isListening,
  ]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const submitAnswerRequest = useCallback(() => {
    pendingAnswerSubmitRef.current = false;
    if (answerSubmissionRef.current) return;

    const answer =
      userTranscriptRef.current.trim() ||
      transcriptAccumulatorRef.current.trim() ||
      userTranscript.trim();

    if (!answer.trim()) {
      setInterviewPhase("answering");
      addNotification("Please provide an answer before submitting.", "error");
      return;
    }

    if (!socket || !session || !currentQuestion) {
      setInterviewPhase("answering");
      addNotification("The interview connection is not ready.", "error");
      return;
    }

    stopListening();
    window.clearInterval(answerTimerRef.current);
    answerTimerRef.current = null;
    answerDeadlineRef.current = null;
    answerSubmissionRef.current = true;
    setIsSubmittingAnswer(true);
    setInterviewPhase("submitting");
    setCurrentMessage("Processing your answer...");
    if (!submissionIdRef.current) {
      submissionIdRef.current =
        window.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    socket.timeout(60000).emit(
      "candidate-answer",
      {
        sessionId: session._id,
        interviewId,
        question: currentQuestion.message,
        answer,
        questionIndex: currentQuestion.questionIndex,
        category: currentQuestion.type,
        idempotencyKey: submissionIdRef.current,
      },
      (timeoutError, response) => {
        answerSubmissionRef.current = false;
        setIsSubmittingAnswer(false);

        if (timeoutError || !response?.success) {
          setInterviewPhase(
            currentQuestion?.requiresCode ? "coding" : "answering",
          );
          if (answerSecondsRemaining > 0) {
            answerDeadlineRef.current =
              Date.now() + answerSecondsRemaining * 1000;
          }
          addNotification(
            response?.message ||
              "Answer could not be saved. Your response is still available; try submitting again.",
            "error",
          );
          return;
        }

        if (response.duplicate) {
          socket.emit("candidate-ready", {
            sessionId: session._id,
            interviewId,
          });
        }

        setUserTranscript("");
        userTranscriptRef.current = "";
        transcriptAccumulatorRef.current = "";
        submissionIdRef.current = "";
        currentQuestionRef.current = null;
        setCurrentQuestion(null);
        setWaitingForNextQuestion(true);
        setInterviewPhase("waiting");
        setAnswerSecondsRemaining(null);
        addNotification("Answer saved.", "success");
      },
    );
  }, [
    addNotification,
    currentQuestion,
    interviewId,
    session,
    socket,
    stopListening,
    userTranscript,
    answerSecondsRemaining,
  ]);

  const handleSubmitAnswer = useCallback(() => {
    if (answerSubmissionRef.current || pendingAnswerSubmitRef.current) return;

    pendingAnswerSubmitRef.current = true;
    stopListening();
    window.clearInterval(answerTimerRef.current);
    answerTimerRef.current = null;
    answerDeadlineRef.current = null;
    setInterviewPhase("submitting");

    submitDelayRef.current = window.setTimeout(() => {
      submitDelayRef.current = null;
      if (pendingAnswerSubmitRef.current) {
        submitAnswerRef.current?.();
      }
    }, 350);
  }, [stopListening]);

  useEffect(() => {
    submitAnswerRef.current = submitAnswerRequest;
  }, [submitAnswerRequest]);

  const handleRunCode = useCallback(() => {
    if (!socket || !session || !currentQuestion) {
      addNotification("The interview connection is not ready.", "error");
      return;
    }

    setIsRunningCode(true);
    setCodeOutput("Running code in the isolated execution service...");
    socket.timeout(30000).emit(
      "run-code",
      {
        sessionId: session._id,
        interviewId,
        questionIndex: currentQuestion.questionIndex,
        code,
        language: codeLanguage,
      },
      (timeoutError, response) => {
        setIsRunningCode(false);
        if (timeoutError || !response?.success) {
          setCodeOutput("");
          addNotification(
            response?.message ||
              "Code execution failed. Check the connection or try again.",
            "error",
          );
          return;
        }

        const result = response.data;
        const testSummary =
          result.totalTests > 0
            ? `Tests passed: ${result.testsPassed}/${result.totalTests}`
            : "Execution completed; no test cases are configured.";
        setCodeOutput(
          [
            `Status: ${result.executionStatus}`,
            testSummary,
            result.stdout ? `\nOutput:\n${result.stdout}` : "",
            result.stderr ? `\nErrors:\n${result.stderr}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        );
      },
    );
  }, [
    addNotification,
    code,
    codeLanguage,
    currentQuestion,
    interviewId,
    session,
    socket,
  ]);

  const handleSubmitCode = useCallback(() => {
    if (answerSubmissionRef.current) return;

    if (!code.trim()) {
      addNotification("Please write some code first.", "error");
      return;
    }

    if (!socket || !session || !currentQuestion) {
      addNotification("The interview connection is not ready.", "error");
      return;
    }

    answerSubmissionRef.current = true;
    setIsSubmittingAnswer(true);
    if (!submissionIdRef.current) {
      submissionIdRef.current =
        window.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
    socket.timeout(60000).emit(
      "submit-code",
      {
        sessionId: session._id,
        interviewId,
        questionIndex: currentQuestion.questionIndex,
        code,
        language: codeLanguage,
        idempotencyKey: submissionIdRef.current,
      },
      (timeoutError, response) => {
        answerSubmissionRef.current = false;
        setIsSubmittingAnswer(false);

        if (timeoutError || !response?.success) {
          addNotification(
            response?.message ||
              "Your solution could not be saved. Please retry.",
            "error",
          );
          return;
        }

        setShowCodeEditor(false);
        setCode("");
        setCodeOutput("");
        submissionIdRef.current = "";
        currentQuestionRef.current = null;
        setCurrentQuestion(null);
        addNotification("Solution saved.", "success");
      },
    );
  }, [
    addNotification,
    code,
    codeLanguage,
    currentQuestion,
    interviewId,
    session,
    socket,
  ]);

  const handleEndInterview = useCallback(
    () => setShowEndConfirmation(true),
    [],
  );

  const timerClass = useMemo(
    () => getTimerClass(timeRemaining, interview),
    [interview, timeRemaining],
  );

  if (loading) {
    return <IntervyoLoader label="Loading interview room" />;
  }

  if (loadError) {
    return (
      <div className="ir-root" data-ir-theme={themeValue}>
        <style>{ROOM_CSS}</style>
        <div className="ir-loading">
          <div className="ir-loading-inner" role="alert">
            <div className="ir-loading-mark">
              <AlertCircle size={24} />
            </div>
            <h1>Could not load interview</h1>
            <p>{loadError}</p>
            <div className="ir-inline" style={{ justifyContent: "center", gap: 10 }}>
              <button
                type="button"
                className="ir-btn ir-btn-primary"
                onClick={() => {
                  void initializeInterview();
                }}
              >
                Retry
              </button>
              <button
                type="button"
                className="ir-btn ir-btn-secondary"
                onClick={() => navigate("/dashboard")}
              >
                Back to dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cameraReady = stream?.getVideoTracks().some(
    (track) => track.readyState === "live",
  );
  const microphoneReady = stream?.getAudioTracks().some(
    (track) => track.readyState === "live",
  );
  const mediaReady = cameraReady && microphoneReady;
  const speechRecognitionAvailable =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  return (
    <div className="ir-root" data-ir-theme={themeValue}>
      <style>{ROOM_CSS}</style>

      <div className="ir-shell">
        <header className="ir-header">
          <div className="ir-header-inner">
            <div className="ir-header-left">
              {sessionStatus !== "active" && (
                <button
                  type="button"
                  className="ir-btn-icon"
                  onClick={() => navigate("/dashboard")}
                  aria-label="Back to dashboard"
                >
                  <ArrowLeft size={19} />
                </button>
              )}

              <div className="ir-status">
                <span
                  className={`ir-status-dot ${
                    socketConnected && sessionStatus === "active"
                      ? "is-live"
                      : ""
                  }`}
                />

                <span className="ir-header-title">
                  {interview?.role || "Interview"}
                </span>
              </div>

              <span className="ir-pill">
                {interview?.difficulty?.toUpperCase() || "MEDIUM"}
              </span>

              <span className="ir-pill ir-pill-muted">
                <Target size={13} />
                {performanceMetrics.questionsAnswered}/
                {performanceMetrics.totalQuestions}
              </span>
            </div>

            <div className="ir-header-right">
              {sessionStatus === "active" && (
                <>
                  <div className={`ir-timer ${timerClass}`}>
                    <Clock3 size={18} />
                    {formatSeconds(timeRemaining)}
                  </div>
                  {!socketConnected && (
                    <button
                      type="button"
                      className="ir-btn ir-btn-secondary"
                      onClick={() => socket?.connect()}
                    >
                      Reconnect
                    </button>
                  )}
                </>
              )}

              {sessionStatus === "active" && (
                <button
                  type="button"
                  className="ir-btn ir-btn-danger"
                  onClick={handleEndInterview}
                  disabled={isEnding || isSubmittingAnswer}
                >
                  {isEnding ? "Ending..." : "End interview"}
                </button>
              )}
            </div>
          </div>
        </header>

        <main
          className={`ir-room ${
            sessionStatus === "ready" && !interviewStarted ? "is-ready" : ""
          }`}
        >
          <section className="ir-stage">
            <div className="ir-video-preview" aria-label="Your camera preview">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="ir-video"
                style={{ opacity: isVideoOn && cameraReady ? 1 : 0 }}
              />

              <BodyLanguageCoach
                videoRef={videoRef}
                isVideoOn={isVideoOn && cameraReady}
                onConfidenceChange={setConfidenceScore}
              />

              {(!isVideoOn || !cameraReady) && (
                <div className="ir-video-placeholder">
                  <div className="ir-video-placeholder-inner">
                    {interview?.role?.charAt(0)?.toUpperCase() || (
                      <UserRound size={42} />
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="ir-stage-scrim" />

            <div className="ir-stage-topbar">
              <div className="ir-stage-label">
                <span
                  className={`ir-status-dot ${
                    sessionStatus === "active" ? "is-live" : ""
                  }`}
                />
                <span>
                  {sessionStatus === "active" ? "Live session" : "Waiting"}
                </span>
              </div>

              <div className="ir-stage-label">
                {!cameraReady
                  ? "Camera unavailable"
                  : isVideoOn
                    ? "Camera on"
                    : "Camera off"}
              </div>
            </div>

            <div className="ir-interviewer-card">
              <div className="ir-interviewer-mark">
                <MessageSquare size={22} />
              </div>

              <div className="ir-interviewer-name">
                Interviewer
              </div>

              <div className="ir-interviewer-state">
                <span
                  className={`ir-status-dot ${
                    socketConnected ? "is-live" : ""
                  }`}
                />

                {aiSpeaking
                  ? "Speaking"
                  : socketConnected
                    ? "Connected"
                    : "Connecting"}
              </div>

              {aiSpeaking && (
                <div className="ir-speaking-bars" aria-label="Interviewer speaking">
                  {[1, 2, 3, 4].map((bar) => (
                    <span
                      key={bar}
                      className="ir-speaking-bar"
                      style={{ height: `${5 + bar * 2}px` }}
                    />
                  ))}
                </div>
              )}
            </div>

            {interviewPhase === "answering" &&
              userTranscript &&
              !showCodeEditor && (
              <div className="ir-transcript">
                <div className="ir-transcript-header">
                  <Mic size={15} />
                  {isRestartingRecognition
                    ? "Reconnecting microphone"
                    : isListening
                      ? "Live response"
                      : "Captured response"}
                </div>

                <p>{userTranscript}</p>
              </div>
            )}

            {currentMessage &&
              sessionStatus === "active" &&
              !showCodeEditor && (
                <div className="ir-message">
                  <div className="ir-message-header">
                    <MessageSquare size={15} />
                    Interviewer message
                  </div>

                  <p>{currentMessage}</p>
                </div>
              )}

            {sessionStatus === "ready" && !interviewStarted && (
              <div className="ir-overlay">
                <div className="ir-ready-card">
                  <div className="ir-ready-mark">
                    <Target size={28} />
                  </div>

                  <h1>Ready to start?</h1>

                  <p>
                    Your session will last{" "}
                    <strong>{interview?.duration} minutes</strong> with
                    approximately{" "}
                    <strong>
                      {performanceMetrics.totalQuestions} questions
                    </strong>
                    .
                  </p>

                  <p>
                    {interruptionPolicy === "assessment"
                      ? "Assessment mode: Fullscreen is required. Leaving fullscreen, switching tabs, or closing this page will automatically end and submit your interview."
                      : "Practice mode: Fullscreen is recommended for focus. If you exit fullscreen or switch tabs, the session stays active and logs the interruption."}
                  </p>
                  {fullscreenError && (
                    <p role="alert" className="ir-error-text">
                      {fullscreenError}
                    </p>
                  )}

                  <div className="ir-ready-grid">
                    <div className="ir-ready-item">
                      <div className="ir-ready-item-label">Role</div>
                      <div className="ir-ready-item-value">
                        {interview?.role || "Interview"}
                      </div>
                    </div>

                    <div className="ir-ready-item">
                      <div className="ir-ready-item-label">Difficulty</div>
                      <div className="ir-ready-item-value">
                        {interview?.difficulty || "Medium"}
                      </div>
                    </div>

                    <div className="ir-ready-item">
                      <div className="ir-ready-item-label">Duration</div>
                      <div className="ir-ready-item-value">
                        {interview?.duration || 0} minutes
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="ir-btn ir-btn-primary"
                    style={{ width: "100%" }}
                    onClick={handleStartInterview}
                    disabled={loading || !mediaReady}
                    aria-label="Enter fullscreen and start interview"
                  >
                    <Play size={17} />
                    {loading
                      ? "Starting..."
                      : isFullscreen
                        ? "Start interview in fullscreen"
                        : "Enter fullscreen & start"}
                  </button>
                </div>
              </div>
            )}

            {showCodeEditor && currentQuestion && (
              <div
                className={`ir-code-overlay ${
                  isCodeFullscreen ? "is-fullscreen" : ""
                }`}
              >
                <div className="ir-code-header">
                  <div className="ir-code-title">
                    <FileCode2 size={20} />
                    <div>
                      <strong>Coding challenge</strong>
                      <span>
                        Question {(currentQuestion.questionIndex || 0) + 1}
                      </span>
                    </div>
                  </div>

                  <div className="ir-inline">
                    <button
                      type="button"
                      className="ir-btn-icon"
                      style={{ color: "#ffffff" }}
                      onClick={() =>
                        setIsCodeFullscreen((previous) => !previous)
                      }
                      aria-label={
                        isCodeFullscreen
                          ? "Exit fullscreen"
                          : "Enter fullscreen"
                      }
                    >
                      {isCodeFullscreen ? (
                        <Minimize2 size={18} />
                      ) : (
                        <Maximize2 size={18} />
                      )}
                    </button>

                    <button
                      type="button"
                      className="ir-btn-icon"
                      style={{ color: "#ffffff" }}
                      onClick={() => setShowCodeEditor(false)}
                      aria-label="Close code editor"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <div className="ir-code-body">
                  <aside className="ir-code-problem">
                    <h3>Problem</h3>
                    <p>{currentQuestion.message}</p>

                    {currentQuestion.codingChallenge?.constraints?.length > 0 && (
                      <>
                        <h3>Constraints</h3>
                        <ul className="ir-code-instructions">
                          {currentQuestion.codingChallenge.constraints.map(
                            (constraint, index) => (
                              <li key={`${index}-${constraint}`}>{constraint}</li>
                            ),
                          )}
                        </ul>
                      </>
                    )}

                    {currentQuestion.codingChallenge?.examples?.map(
                      (example, index) => (
                        <div
                          className="ir-code-example"
                          key={`${index}-${example.input}`}
                        >
                          <h3>Example {index + 1}</h3>
                          <p>Input: {example.input}</p>
                          <p>Output: {example.output}</p>
                          {example.explanation && <p>{example.explanation}</p>}
                        </div>
                      ),
                    )}

                    {!currentQuestion.codingChallenge?.constraints?.length &&
                      !currentQuestion.codingChallenge?.examples?.length && (
                        <ul className="ir-code-instructions">
                          <li>Write clear and maintainable code.</li>
                          <li>Consider edge cases.</li>
                          <li>Think about time and space complexity.</li>
                        </ul>
                      )}
                  </aside>

                  <section className="ir-code-editor">
                    <div className="ir-code-toolbar">
                      <div className="ir-code-select-wrap">
                        <select
                          className="ir-code-select"
                          value={codeLanguage}
                          onChange={(event) => {
                            const language = event.target.value;
                            // Update both state and the ref so socket handlers
                            // read the latest value without needing a reconnect.
                            setCodeLanguage(language);
                            codeLanguageRef.current = language;
                            setCode(
                              currentQuestion.codingChallenge?.starterCode?.[
                                language
                              ] || getStarterCode(language),
                            );
                            setCodeOutput("");
                          }}
                        >
                          {LANGUAGES.filter(
                            (language) =>
                              !currentQuestion.codingChallenge
                                ?.supportedLanguages?.length ||
                              currentQuestion.codingChallenge.supportedLanguages.includes(
                                language.value,
                              ),
                          ).map((language) => (
                            <option
                              key={language.value}
                              value={language.value}
                            >
                              {language.icon} {language.label}
                            </option>
                          ))}
                        </select>

                        <ChevronDown
                          className="ir-code-select-icon"
                          size={15}
                        />
                      </div>

                      <button
                        type="button"
                        className="ir-btn ir-btn-secondary"
                        onClick={handleRunCode}
                        disabled={isRunningCode || isSubmittingAnswer}
                      >
                        <Play size={15} />
                        {isRunningCode ? "Running..." : "Run code"}
                      </button>

                      <span
                        style={{
                          color: "#a3a3a3",
                          fontSize: 12,
                        }}
                      >
                        {code.length} characters
                      </span>
                    </div>

                    <div style={{ flex: 1, minHeight: 0 }}>
                      <Editor
                        height="100%"
                        language={codeLanguage}
                        value={code}
                        onChange={(value) => setCode(value || "")}
                        theme="vs-dark"
                        options={{
                          minimap: { enabled: false },
                          fontSize: 14,
                          lineNumbers: "on",
                          scrollBeyondLastLine: false,
                          automaticLayout: true,
                          tabSize: 2,
                          wordWrap: "on",
                          padding: {
                            top: 14,
                            bottom: 14,
                          },
                        }}
                      />
                    </div>

                    {codeOutput && (
                      <div className="ir-code-output">
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            marginBottom: 8,
                            color: "#ffffff",
                            fontSize: 13,
                            fontWeight: 500,
                          }}
                        >
                          <CheckCircle size={15} color="#7ee787" />
                          Output
                        </div>

                        <pre>{codeOutput}</pre>
                      </div>
                    )}
                  </section>
                </div>

                <div className="ir-code-footer">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: "#a3a3a3",
                      fontSize: 12,
                    }}
                  >
                    <Clock3 size={15} />
                    {formatSeconds(timeRemaining)} remaining
                  </div>

                  <div className="ir-inline" style={{ gap: 8 }}>
                    <button
                      type="button"
                      className="ir-btn"
                      style={{
                        background: "transparent",
                        color: "#a3a3a3",
                      }}
                      onClick={() => setShowCodeEditor(false)}
                    >
                      Close
                    </button>

                    <button
                      type="button"
                      className="ir-btn ir-btn-primary"
                      onClick={handleSubmitCode}
                      disabled={!code.trim() || isSubmittingAnswer}
                    >
                      <Send size={15} />
                      Submit solution
                    </button>
                  </div>
                </div>
              </div>
            )}

            {sessionStatus === "active" && !showCodeEditor && (
              <div className="ir-controls">
                {currentQuestion &&
                  !currentQuestion.requiresCode &&
                  ["answering", "submitting"].includes(interviewPhase) && (
                    <>
                      <div className="ir-capture-status" role="status" aria-live="polite">
                        <span
                          className={`ir-capture-dot ${
                            isListening && interviewPhase === "answering"
                              ? "is-recording"
                              : ""
                          }`}
                        />
                        {interviewPhase === "submitting"
                          ? "Submitting answer"
                          : isRestartingRecognition
                            ? "Reconnecting mic"
                            : isListening
                              ? "Capturing answer"
                              : !speechRecognitionAvailable
                                ? "Type your answer"
                                : isAudioOn
                                  ? "Mic paused · type or resume"
                                  : "Mic off · type or turn it on"}
                      </div>
                      {answerSecondsRemaining !== null && (
                        <div
                          className="ir-answer-clock"
                          role="timer"
                          aria-label={`Time to answer: ${formatSeconds(
                            answerSecondsRemaining,
                          )}`}
                        >
                          <div className="ir-answer-clock-label">
                            <Clock3 size={14} />
                            Time to answer
                            <strong>
                              {formatSeconds(answerSecondsRemaining)}
                            </strong>
                          </div>
                          <div
                            className="ir-answer-clock-track"
                            aria-hidden="true"
                          >
                            <div
                              className="ir-answer-clock-fill"
                              style={{
                                width: `${
                                  (answerSecondsRemaining /
                                    answerTimeLimit) *
                                  100
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}

                {questionCountdown !== null && (
                  <div
                    className="ir-countdown"
                    role="status"
                    aria-live="polite"
                    aria-label={`Thinking time: ${questionCountdown} seconds`}
                  >
                    <span>
                      Thinking time · <strong>{questionCountdown}s</strong>
                    </span>
                    <div
                      className="ir-countdown-track"
                      aria-hidden="true"
                    >
                      <div
                        className="ir-countdown-fill"
                        style={{
                          width: `${
                            ((THINKING_TIME_SECONDS - questionCountdown) /
                              THINKING_TIME_SECONDS) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {waitingForNextQuestion && !currentQuestion && (
                  <div className="ir-action" role="status">
                    <Activity size={16} />
                    Waiting for next question...
                  </div>
                )}

                {currentQuestion &&
                  !currentQuestion.requiresCode &&
                  !aiSpeaking &&
                  (interviewPhase === "answering" || interviewPhase === "speaking") && (
                    <button
                      type="button"
                      className="ir-action"
                      onClick={() => {
                        if (lastQuestionAudioRef.current) {
                          audioQueueRef.current.push({
                            ...lastQuestionAudioRef.current,
                            type: "replay",
                          });
                          processAudioQueue();
                        } else if (currentQuestion?.message) {
                          setAiSpeaking(true);
                          speakText(currentQuestion.message, () =>
                            setAiSpeaking(false),
                          );
                        }
                      }}
                      disabled={isSubmittingAnswer}
                      aria-label="Replay question audio"
                    >
                      <MessageSquare size={16} />
                      Replay
                    </button>
                  )}

                {currentQuestion &&
                  !currentQuestion.requiresCode &&
                  !isListening &&
                  !aiSpeaking &&
                  interviewPhase === "answering" && (
                    <button
                      type="button"
                      className="ir-action"
                      onClick={startListening}
                      disabled={!speechRecognitionAvailable || isSubmittingAnswer}
                      aria-label={
                        userTranscript ? "Resume microphone" : "Start microphone"
                      }
                    >
                      <Mic size={16} />
                      {userTranscript ? "Resume mic" : "Start mic"}
                    </button>
                  )}

                {isListening && (
                  <button
                    type="button"
                    className="ir-action ir-action-submit"
                    onClick={handleSubmitAnswer}
                    disabled={isSubmittingAnswer}
                  >
                    <Send size={16} />
                    {isSubmittingAnswer ? "Submitting..." : "Finish & submit"}
                  </button>
                )}

                {!isListening &&
                !isRestartingRecognition &&
                  currentQuestion &&
                interviewPhase === "answering" &&
                  userTranscript.trim().length > 0 && (
                    <button
                      type="button"
                      className="ir-action ir-action-submit"
                      onClick={handleSubmitAnswer}
                      disabled={isSubmittingAnswer}
                    >
                      <Send size={16} />
                      {isSubmittingAnswer ? "Submitting..." : "Submit answer"}
                    </button>
                  )}

                {aiSpeaking && (
                  <div className="ir-action" style={{ cursor: "default" }}>
                    <Activity size={16} />
                    Speaking
                  </div>
                )}

                {!aiSpeaking && isListening && (
                  <div className="ir-action" style={{ cursor: "default" }}>
                    <Mic size={16} />
                    Recording answer
                  </div>
                )}

                <button
                  type="button"
                  className="ir-control ir-control-end"
                  onClick={handleEndInterview}
                  title="End interview"
                  aria-label="End interview"
                  disabled={isEnding || isSubmittingAnswer}
                >
                  <Phone size={18} />
                </button>
              </div>
            )}
          </section>

          <aside className="ir-sidebar">
            <div className="ir-sidebar-header">
              <div className="ir-sidebar-title">
                <Settings2 size={17} />
                Session overview
              </div>

              <span
                className={`ir-pill ${
                  sessionStatus === "active"
                    ? "ir-pill-success"
                    : "ir-pill-muted"
                }`}
              >
                {sessionStatus === "active"
                  ? lifecycleState || "Live"
                  : "Ready"}
              </span>
            </div>

            <div className="ir-sidebar-content">
              <section className="ir-sidebar-section">
                <div className="ir-sidebar-label">Current question</div>

                <div className="ir-question-card">
                  {currentQuestion ? (
                    <>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          marginBottom: 12,
                          color: "var(--ir-mute)",
                          fontSize: 12,
                        }}
                      >
                        <Code2 size={14} />
                        {currentQuestion.requiresCode
                          ? "Coding question"
                          : "Interview question"}
                      </div>

                      <p>{currentQuestion.message}</p>
                    </>
                  ) : (
                    <div className="ir-question-card-empty">
                      The next question will appear here.
                    </div>
                  )}
                </div>
              </section>

              {currentQuestion &&
                !currentQuestion.requiresCode &&
                sessionStatus === "active" && (
                  <section className="ir-sidebar-section ir-answer-section">
                    <label className="ir-sidebar-label" htmlFor="answer-draft">
                      Review your answer
                    </label>
                    <textarea
                      id="answer-draft"
                      className="ir-answer-draft"
                      value={userTranscript}
                      onChange={(event) => {
                        const draft = event.target.value;
                        setUserTranscript(draft);
                        userTranscriptRef.current = draft;
                        transcriptAccumulatorRef.current = draft;
                      }}
                      placeholder="Type your answer or use the microphone. Review and edit the transcript before submitting."
                      aria-describedby="answer-draft-hint"
                      disabled={isSubmittingAnswer || isEnding}
                    />
                    <div className="ir-answer-hint" id="answer-draft-hint">
                      {speechRecognitionAvailable
                        ? `Your answer is captured live for up to ${Math.ceil(
                            answerTimeLimit / 60,
                          )} minute(s). Silence will not stop recording; finish and submit when you are ready.`
                        : "Speech recognition is not available in this browser. You can type your answer here."}
                    </div>
                    {speechRecognitionError && (
                      <div className="ir-answer-hint" role="alert">
                        {speechRecognitionError}
                      </div>
                    )}
                    <div
                      style={{
                        marginTop: 10,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <label
                        htmlFor="speech-lang-select"
                        style={{
                          fontSize: 12,
                          color: "var(--ir-mute)",
                        }}
                      >
                        Voice language
                      </label>
                      <select
                        id="speech-lang-select"
                        value={speechLanguage}
                        onChange={(e) => {
                          const nextLang = e.target.value;
                          setSpeechLanguage(nextLang);
                          if (recognitionRef.current) {
                            recognitionRef.current.lang = nextLang;
                          }
                        }}
                        disabled={isListening || isSubmittingAnswer}
                        style={{
                          padding: "4px 8px",
                          borderRadius: 8,
                          border: "1px solid var(--ir-hairline)",
                          background: "var(--ir-canvas)",
                          color: "var(--ir-ink)",
                          fontSize: 12,
                        }}
                      >
                        <option value="en-US">English (US)</option>
                        <option value="en-GB">English (UK)</option>
                        <option value="en-IN">English (IN)</option>
                        <option value="es-ES">Spanish</option>
                        <option value="fr-FR">French</option>
                        <option value="de-DE">German</option>
                        <option value="ja-JP">Japanese</option>
                      </select>
                    </div>
                    <div
                      className="ir-answer-hint"
                      style={{ marginTop: 8, fontSize: 11 }}
                    >
                      Privacy: Browser speech recognition and text-to-speech may
                      be processed by your browser vendor or external voice
                      providers. Only text transcripts (not raw audio) are
                      stored.
                    </div>
                  </section>
                )}

              <section className="ir-sidebar-section ir-confidence-section">
                <div className="ir-sidebar-label">Body language confidence</div>
                <div className="ir-metric">
                  <span className="ir-metric-label">Confidence score</span>
                  <span className="ir-metric-value">{confidenceScore}%</span>
                </div>
                <div
                  className="ir-confidence-track"
                  role="progressbar"
                  aria-label="Body language confidence"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={confidenceScore}
                >
                  <div
                    className="ir-confidence-fill"
                    style={{
                      width: `${confidenceScore}%`,
                      background:
                        confidenceScore < 70
                          ? "var(--ir-danger)"
                          : "var(--ir-success)",
                    }}
                  />
                </div>
              </section>

              <section className="ir-sidebar-section">
                <div className="ir-sidebar-label">Session details</div>

                <div className="ir-metric-list">
                  <MetricRow
                    label="Role"
                    value={interview?.role || "—"}
                  />

                  <MetricRow
                    label="Difficulty"
                    value={interview?.difficulty || "—"}
                  />

                  <MetricRow
                    label="Duration"
                    value={
                      interview?.duration
                        ? `${interview.duration} min`
                        : "—"
                    }
                  />

                  <MetricRow
                    label="Connection"
                    value={socketConnected ? "Stable" : "Connecting"}
                  />
                </div>
              </section>
            </div>
          </aside>
        </main>

        <div className="ir-notifications" aria-live="polite">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`ir-notification ${notification.type}`}
            >
              {notification.type === "success" && (
                <CheckCircle size={17} color="var(--ir-success)" />
              )}

              {notification.type === "error" && (
                <AlertCircle size={17} color="var(--ir-danger)" />
              )}

              {notification.type === "info" && (
                <Activity size={17} />
              )}

              <span>{notification.message}</span>
            </div>
          ))}
        </div>

        {showEndConfirmation && (
          <div
            className="ir-confirm-overlay"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !isEnding) {
                setShowEndConfirmation(false);
              }
            }}
            onClick={() => {
              if (!isEnding) setShowEndConfirmation(false);
            }}
          >
            <section
              className="ir-confirm-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ir-end-confirm-title"
              aria-describedby="ir-end-confirm-description"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="ir-confirm-icon">
                <AlertCircle size={22} />
              </div>
              <h2 id="ir-end-confirm-title">End this interview?</h2>
              <p id="ir-end-confirm-description">
                Your interview will be submitted and you will leave the room.
                You cannot resume this session afterward.
              </p>
              <div className="ir-confirm-actions">
                <button
                  type="button"
                  className="ir-confirm-button"
                  autoFocus
                  onClick={() => setShowEndConfirmation(false)}
                  disabled={isEnding}
                >
                  Keep interviewing
                </button>
                <button
                  type="button"
                  className="ir-confirm-button ir-confirm-button-danger"
                  onClick={() => void finishInterview()}
                  disabled={isEnding}
                >
                  {isEnding ? "Ending..." : "End interview"}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewRoom;