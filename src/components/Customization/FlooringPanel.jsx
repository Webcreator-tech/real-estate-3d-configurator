import React from "react";
import { FLOOR_FINISHES, useCustomization } from "../../state/customization";

export default function FlooringPanel({ onClose }) {
  const { floorFinish, setFloorFinish } = useCustomization();

  return (
    <div className="customization-panel flooring-panel">
      <div className="panel-header">
        <div className="panel-title-group">
          <span className="panel-badge">Interior Finishes</span>
          <h3 className="panel-title">Premium Flooring</h3>
        </div>
        <button className="panel-close-btn" onClick={onClose} aria-label="Close panel">
          ✕
        </button>
      </div>

      <div className="panel-status-bar">
        <div className="target-hint">Choose a floor material for the entire interior.</div>
      </div>

      <div className="color-palette-scroll">
        <div className="color-palette-grid">
          {FLOOR_FINISHES.map((finish) => {
            const selected = floorFinish === finish.id;
            return (
              <button
                key={finish.id}
                type="button"
                className={`color-swatch-btn ${selected ? "selected" : ""}`}
                onClick={() => setFloorFinish(finish.id)}
                title={finish.name}
                aria-pressed={selected}
              >
                <span
                  className="color-swatch-circle flooring-swatch"
                  style={{
                    width: 38,
                    height: 28,
                    borderRadius: 6,
                    background: finish.swatch,
                    boxShadow: selected ? "0 0 0 2px #38bdf8" : "none",
                  }}
                />
                <span className="color-swatch-name">{finish.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
