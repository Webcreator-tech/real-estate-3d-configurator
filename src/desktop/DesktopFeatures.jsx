import React from "react";
import { useCustomization } from "../state/customization";

const icons = {
  walls: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 9v12" /></>,
  furniture: <><path d="M5 10V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" /><rect x="2" y="10" width="20" height="7" rx="2" /><path d="M4 17v3m16-3v3" /></>,
  flooring: <><rect x="3" y="4" width="18" height="16" rx="1" /><path d="M3 10h18M9 4v6m6 0v10M9 10v10" /></>,
  lighting: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" /></>,
  ceiling: <><path d="m3 10 9-7 9 7v10H3z" /><path d="M9 20v-8h6v8" /></>,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" /></>,
  topView: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 8h10M7 12h4m2 0h4M7 16h10" /></>,
};

function FeatureIcon({ name }) {
  return (
    <span className="desktop-feature-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {icons[name]}
      </svg>
    </span>
  );
}

export function DesktopTopViewButton({ active, onToggle }) {
  return (
    <button type="button" className={`desktop-top-view-toggle${active ? " is-active" : ""}`} aria-pressed={active} onClick={onToggle}>
      <FeatureIcon name="topView" /><span>Top View</span>
    </button>
  );
}

export default function DesktopFeatures({ open, onToggle, onOpen }) {
  const { activePanel, setActivePanel, ceilingVisible, setCeilingVisible, setResetModalOpen } = useCustomization();
  const panels = [["walls", "Walls"], ["furniture", "Furniture"], ["flooring", "Flooring"], ["lighting", "Lighting"]];

  const togglePanel = (name) => {
    onOpen();
    setActivePanel((current) => current === name ? null : name);
  };

  return (
    <nav className={`desktop-features${open ? " is-open" : ""}`} aria-label="Features">
      <button type="button" className="desktop-features-toggle" aria-label={open ? "Close features" : "Features"} aria-expanded={open} aria-controls="desktop-feature-items" onClick={onToggle}>
        <span className="desktop-feature-icon features-toggle-symbol" aria-hidden="true">
          <span className="features-toggle-open">+</span>
          <span className="features-toggle-close">×</span>
        </span>
        <span className="features-toggle-label" aria-hidden="true">
          <span className="features-toggle-open">Features</span>
          <span className="features-toggle-close">Close</span>
        </span>
      </button>
      <div className="desktop-features-reveal" aria-hidden={!open} inert={!open}>
        <div className="desktop-features-clip">
          <div className="desktop-feature-items" id="desktop-feature-items">
            {panels.map(([id, label]) => (
              <button key={id} type="button" className={`desktop-feature-item${activePanel === id ? " is-active" : ""}`} aria-pressed={activePanel === id} onClick={() => togglePanel(id)}>
                <FeatureIcon name={id} /><span>{label}</span>
              </button>
            ))}
            <button type="button" className="desktop-feature-item" aria-pressed={ceilingVisible} onClick={() => setCeilingVisible((visible) => !visible)}>
              <FeatureIcon name="ceiling" /><span>Ceiling {ceilingVisible ? "ON" : "OFF"}</span>
            </button>
            <button type="button" className="desktop-feature-item" onClick={() => setResetModalOpen(true)}>
              <FeatureIcon name="reset" /><span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
