"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CakeSlice, Check, ChevronLeft, ChevronRight, CircleHelp, RotateCcw, Save, Sparkles, Undo2, Redo2 } from "lucide-react";
import type { CakeConfig, CakeDecoration, CakeFlavor, CakeShape, CakeTheme, FrostingStyle } from "./types";
import { defaultCakeConfig } from "./types";
import { cakeConfigSchema } from "./validation";

const CakeViewport = dynamic(() => import("./CakeViewport"), { ssr: false, loading: () => <div className="cake-loading"><span className="cake-loader" />Preparing your cake...</div> });
const STORAGE_KEY = "caketogether.studio-draft.v1";
const frostingPalette = ["#e6a2b2", "#f2d9c5", "#b9a4cf", "#d5dbb2", "#e6c87d", "#d78e78", "#fff5e9", "#8f6b87"];
const flavors: { id: CakeFlavor; name: string; swatch: string }[] = [
  { id: "vanilla", name: "Vanilla", swatch: "#d5a871" },
  { id: "chocolate", name: "Chocolate", swatch: "#60413b" },
  { id: "strawberry", name: "Strawberry", swatch: "#cf8580" },
  { id: "red velvet", name: "Red velvet", swatch: "#a44850" },
];

export default function CakeStudio() {
  const [history, setHistory] = useState<CakeConfig[]>([defaultCakeConfig]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [cameraReset, setCameraReset] = useState(0);
  const config = history[historyIndex] ?? defaultCakeConfig;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = cakeConfigSchema.safeParse(JSON.parse(raw));
        if (parsed.success) setHistory([parsed.data]);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      setSaved(true);
      const timer = window.setTimeout(() => setSaved(false), 1400);
      return () => window.clearTimeout(timer);
    } catch {
      setSaved(false);
    }
  }, [config, loaded]);

  const update = (patch: Partial<CakeConfig>) => {
    const next = { ...config, ...patch };
    setHistory((items) => [...items.slice(0, historyIndex + 1), next]);
    setHistoryIndex(historyIndex + 1);
  };
  const undo = () => { if (historyIndex > 0) setHistoryIndex(historyIndex - 1); };
  const redo = () => { if (historyIndex < history.length - 1) setHistoryIndex(historyIndex + 1); };
  const reset = () => { setHistory((items) => [...items.slice(0, historyIndex + 1), defaultCakeConfig]); setHistoryIndex(historyIndex + 1); };
  const flipDecoration = (decoration: CakeDecoration) => {
    const decorations = config.decorations.includes(decoration) ? config.decorations.filter((item) => item !== decoration) : [...config.decorations, decoration];
    update({ decorations });
  };
  const summary = useMemo(() => `${config.layers} ${config.layers === 1 ? "layer" : "layers"} · ${config.flavor} · ${config.shape}`, [config]);

  return <main className={`studio-page theme-${config.theme}`}>
    <header className="studio-header"><Link className="studio-brand" href="/"><span className="brand-mark"><CakeSlice size={18} /></span><span>Cake<span className="brand-light">Together</span></span></Link><div className="studio-crumb"><span>CREATE</span><i /> Cake studio</div><div className="studio-header-actions"><span className="draft-status"><span className="status-dot" />{saved ? "Draft saved" : loaded ? "Saved on this device" : "Loading draft"}</span><Link href="/create/settings" className="studio-close">Set up celebration <ChevronRight size={14} /></Link></div></header>
    <div className="studio-main">
      <aside className="studio-controls">
        <div className="studio-heading"><span className="tiny-label">Make it feel like them</span><h1>A cake with<br /><em>a little heart.</em></h1><p>Choose the details. Your cake changes as you do.</p></div>
        <section className="studio-control-group"><div className="control-title"><span>01</span><h2>Shape</h2></div><div className="shape-options">{(["round", "square", "heart"] as CakeShape[]).map((shape) => <button key={shape} className={`shape-choice ${config.shape === shape ? "selected" : ""}`} onClick={() => update({ shape })} aria-pressed={config.shape === shape}><span className={`shape-icon shape-${shape}`} />{shape}</button>)}</div></section>
        <section className="studio-control-group"><div className="control-title"><span>02</span><h2>Flavor</h2></div><div className="flavor-options">{flavors.map((flavor) => <button className={`flavor-choice ${config.flavor === flavor.id ? "selected" : ""}`} key={flavor.id} onClick={() => update({ flavor: flavor.id })} aria-pressed={config.flavor === flavor.id}><i style={{ background: flavor.swatch }} />{flavor.name}{config.flavor === flavor.id && <Check size={14} />}</button>)}</div></section>
        <section className="studio-control-group"><div className="control-title"><span>03</span><h2>Layers</h2></div><div className="layer-control"><button onClick={() => update({ layers: Math.max(1, config.layers - 1) as CakeConfig["layers"] })} disabled={config.layers <= 1} aria-label="Remove a layer"><ChevronLeft size={17} /></button><span>{config.layers}<small>{config.layers === 1 ? "tier" : "tiers"}</small></span><button onClick={() => update({ layers: Math.min(3, config.layers + 1) as CakeConfig["layers"] })} disabled={config.layers >= 3} aria-label="Add a layer"><ChevronRight size={17} /></button></div></section>
        <section className="studio-control-group"><div className="control-title"><span>04</span><h2>Frosting</h2></div><div className="frosting-colors">{frostingPalette.map((color) => <button key={color} style={{ backgroundColor: color }} className={`frost-swatch ${config.frostingColor === color ? "selected" : ""}`} onClick={() => update({ frostingColor: color })} aria-label={`Frosting color ${color}`} aria-pressed={config.frostingColor === color}>{config.frostingColor === color && <Check size={13} />}</button>)}<label className="custom-color" title="Custom frosting color"><input aria-label="Custom frosting color" type="color" value={config.frostingColor} onChange={(event) => update({ frostingColor: event.target.value })} /><span>+</span></label></div><div className="frost-style">{(["smooth", "textured", "drip"] as FrostingStyle[]).map((style) => <button key={style} className={config.frostingStyle === style ? "selected" : ""} onClick={() => update({ frostingStyle: style })} aria-pressed={config.frostingStyle === style}>{style}</button>)}</div></section>
        <section className="studio-control-group"><div className="control-title"><span>05</span><h2>Finishing touches</h2></div><div className="decoration-options">{(["sprinkles", "berries", "flowers"] as CakeDecoration[]).map((decoration) => <button key={decoration} onClick={() => flipDecoration(decoration)} aria-pressed={config.decorations.includes(decoration)} className={config.decorations.includes(decoration) ? "selected" : ""}><span>{decoration === "sprinkles" ? "✦" : decoration === "berries" ? "●" : "✿"}</span>{decoration}<i /></button>)}</div></section>
      </aside>

      <section className="studio-preview" aria-label="Interactive 3D cake preview"><div className="preview-top"><div><span className="tiny-label">LIVE PREVIEW</span><p>{summary}</p></div><div className="preview-controls"><button onClick={undo} disabled={historyIndex === 0} aria-label="Undo change"><Undo2 size={16} /></button><button onClick={redo} disabled={historyIndex >= history.length - 1} aria-label="Redo change"><Redo2 size={16} /></button><button onClick={() => setCameraReset(cameraReset + 1)} aria-label="Reset camera"><RotateCcw size={15} /></button></div></div><div className="preview-canvas-wrap"><CakeViewport config={config} key={cameraReset} /><div className="preview-hint"><span>↻</span> Drag to turn · pinch to zoom</div><div className="scene-badge"><span>✧</span> made with love</div></div><div className="preview-caption"><span><Sparkles size={14} /> Your cake, your way</span><p>Every detail is a little more personal.</p></div></section>

      <aside className="studio-details"><div className="details-heading"><span className="tiny-label">THE LITTLE DETAILS</span><CircleHelp size={15} /></div><label className="studio-field">Celebrating<input maxLength={40} value={config.recipientName} onChange={(event) => update({ recipientName: event.target.value })} placeholder="Who are we celebrating?" /></label><label className="studio-field">Cake message<input maxLength={24} value={config.message} onChange={(event) => update({ message: event.target.value })} placeholder="Make a wish" /><small>{config.message.length}/24</small></label><div className="studio-field"><span className="field-label">Candles</span><div className="candle-choices">{[1, 3, 5, 7].map((count) => <button key={count} onClick={() => update({ candles: count })} className={config.candles === count ? "selected" : ""} aria-pressed={config.candles === count}>{count}</button>)}</div></div><div className="studio-field"><span className="field-label">Setting the scene</span><div className="theme-choices">{(["warm", "lavender", "celebration"] as CakeTheme[]).map((theme) => <button key={theme} onClick={() => update({ theme })} className={config.theme === theme ? "selected" : ""} aria-pressed={config.theme === theme}><i className={`theme-dot dot-${theme}`} />{theme}</button>)}</div></div><div className="studio-note"><Sparkles size={15} /><p>Your cake draft saves to this device as you make it.</p></div><div className="studio-bottom-actions"><button className="studio-reset" onClick={reset}><RotateCcw size={14} /> Reset cake</button><span><Save size={13} /> Draft only</span></div></aside>
    </div>
    <footer className="studio-footer"><Link href="/"><ArrowLeft size={14} /> Exit studio</Link><span>Step 1 of 3 <i /><b>Design your cake</b><i /> Celebration setup comes next</span><div><span className="studio-secure"><Save size={12} /> Saved on this device</span></div></footer>
  </main>;
}
