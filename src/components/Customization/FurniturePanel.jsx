import React, { useState } from "react";
import {
  useCustomization,
  FURNITURE_CATALOG,
} from "../../state/customization";
import { FURNITURE_ROOMS } from "../../state/furniturePlacement";
import "./FurnitureCatalog.css";

const FURNITURE_FABRIC_COLORS = [
  { name: "Slate Grey", hex: "#4A5568" },
  { name: "Cream Bouclé", hex: "#E2E8F0" },
  { name: "Caramel Leather", hex: "#8D6E63" },
  { name: "Forest Velvet", hex: "#2E7D32" },
  { name: "Mustard Accent", hex: "#D69E2E" },
  { name: "Midnight Charcoal", hex: "#1A202C" },
  { name: "Warm Walnut", hex: "#78543B" },
  { name: "Natural Oak", hex: "#BC956D" },
  { name: "Sage Linen", hex: "#899475" },
  { name: "Ocean Teal", hex: "#38666A" },
  { name: "Dusty Rose", hex: "#C99591" },
  { name: "Soft Ivory", hex: "#F1E8D6" },
];

export default function FurniturePanel({ onClose, topView = false, resolvePosition, canPlace }) {
  const {
    furniture,
    selectedFurniture,
    selectedFurnitureId,
    addFurniture,
    selectFurniture,
    updateFurniture,
    removeFurniture,
  } = useCustomization();

  const [activeTab, setActiveTab] = useState(selectedFurniture ? "edit" : "add");
  const [prevSelectedId, setPrevSelectedId] = useState(selectedFurnitureId);
  const [placementNotice, setPlacementNotice] = useState("");
  const [roomFilter, setRoomFilter] = useState("all");

  // Synchronize active tab during render when selection changes
  if (prevSelectedId !== selectedFurnitureId) {
    setPrevSelectedId(selectedFurnitureId);
    setPlacementNotice("");
    if (selectedFurnitureId) {
      setActiveTab("edit");
    } else if (activeTab === "edit") {
      setActiveTab("add");
    }
  }

  const handleAddItem = (type) => {
    const id = addFurniture(type);
    if (!id) {
      const item = FURNITURE_CATALOG.find((entry) => entry.type === type);
      setPlacementNotice(furniture.length >= 100 ? "The 100 item limit has been reached."
        : `No clear space in ${FURNITURE_ROOMS[item.room].name}. Move or remove an item first.`);
      return;
    }
    setPlacementNotice("");
    setActiveTab("edit");
  };

  const handleNudgePosition = (axis, delta) => {
    if (!selectedFurniture) return;
    const current = [...selectedFurniture.position];
    if (axis === "x") current[0] = Math.max(-4.0, Math.min(4.0, current[0] + delta));
    if (axis === "z") current[2] = Math.max(-5.8, Math.min(6.5, current[2] + delta));
    const position = topView ? (resolvePosition?.(selectedFurniture, current) ?? current) : current;
    setPlacementNotice(topView && Math.hypot(position[0] - current[0], position[2] - current[2]) > 0.01
      ? "Wall or floor edge reached." : "");
    updateFurniture(selectedFurniture.id, { position });
  };

  const handleRotate = (angleDelta) => {
    if (!selectedFurniture) return;
    const currentRot = [...selectedFurniture.rotation];
    currentRot[1] = (currentRot[1] + angleDelta) % (Math.PI * 2);
    if (topView && canPlace && !canPlace({ ...selectedFurniture, rotation: currentRot })) {
      setPlacementNotice("Not enough room to rotate here.");
      return;
    }
    setPlacementNotice("");
    updateFurniture(selectedFurniture.id, { rotation: currentRot });
  };

  const handleSetScale = (scaleFactor) => {
    if (!selectedFurniture) return;
    const scale = [scaleFactor, scaleFactor, scaleFactor];
    if (topView && canPlace && !canPlace({ ...selectedFurniture, scale })) {
      setPlacementNotice("Not enough room for this size here.");
      return;
    }
    setPlacementNotice("");
    updateFurniture(selectedFurniture.id, {
      scale,
    });
  };

  const handleColorChange = (hex) => {
    if (!selectedFurniture) return;
    updateFurniture(selectedFurniture.id, { color: hex });
  };

  return (
    <div className="customization-panel furniture-panel">
      <div className="panel-header">
        <div className="panel-title-group">
          <span className="panel-badge">Interior Staging</span>
          <h3 className="panel-title">Furniture & Decor</h3>
        </div>
        <button className="panel-close-btn" onClick={onClose} aria-label="Close panel">
          ✕
        </button>
      </div>

      {/* Tabs */}
      <div className="panel-tab-bar">
        <button
          className={`panel-tab-btn ${activeTab === "add" ? "active" : ""}`}
          onClick={() => setActiveTab("add")}
        >
          Add Items ({furniture.length})
        </button>
        <button
          className={`panel-tab-btn ${activeTab === "edit" ? "active" : ""}`}
          onClick={() => setActiveTab("edit")}
          disabled={!selectedFurniture}
        >
          {selectedFurniture ? `Edit: ${selectedFurniture.name}` : "Select Item to Edit"}
        </button>
      </div>

      {/* Tab 1: Catalog of Items */}
      {activeTab === "add" && (
        <div className="furniture-catalog-scroll">
          <div className="catalog-room-filters" aria-label="Browse by recommended room">
            {[["all", "All"], ...Object.entries(FURNITURE_ROOMS).map(([id, room]) => [id, room.name])].map(([id, name]) => (
              <button key={id} type="button" aria-pressed={roomFilter === id}
                className={roomFilter === id ? "is-active" : ""}
                onClick={() => { setRoomFilter(id); setPlacementNotice(""); }}>
                {name}
              </button>
            ))}
          </div>
          {placementNotice && <p className="catalog-placement-notice" role="status">{placementNotice}</p>}
          <div className="furniture-catalog-grid">
            {FURNITURE_CATALOG.filter((item) => roomFilter === "all" || item.room === roomFilter).map((item) => (
              <div key={item.type} className="furniture-catalog-card">
                <div className="card-info">
                  <span className="card-category">{item.category}</span>
                  <span className="card-title">{item.name}</span>
                  <span className="catalog-room-label">{FURNITURE_ROOMS[item.room].name}</span>
                </div>
                <button
                  className="card-add-btn"
                  onClick={() => handleAddItem(item.type)}
                >
                  + Add
                </button>
              </div>
            ))}
          </div>

          <div className="catalog-status-note">
            Items are placed in their recommended room. Use Top View or the position controls to move them.
          </div>
        </div>
      )}

      {/* Tab 2: Transform & Style Selected Item */}
      {activeTab === "edit" && selectedFurniture && (
        <div className="furniture-editor-scroll">
          {/* Item Banner & Deselect */}
          <div className="selected-item-banner">
            <span className="item-name-tag">{selectedFurniture.name}</span>
            <button
              className="deselect-btn"
              onClick={() => selectFurniture(null)}
            >
              Deselect
            </button>
          </div>

          {/* Position Controls */}
          <div className="control-row-group">
            <span className="control-label">Position (Move on Floor)</span>
            {topView && <p className="top-view-position-note">Drag in Top View · X {selectedFurniture.position[0].toFixed(2)} m · Z {selectedFurniture.position[2].toFixed(2)} m</p>}
            <div className="dpad-nudge-grid">
              <button
                className="nudge-btn"
                onClick={() => handleNudgePosition("z", topView ? -0.1 : -0.4)}
                title="Move Forward"
              >
                ▲ Forward
              </button>
              <div className="dpad-middle-row">
                <button
                  className="nudge-btn"
                  onClick={() => handleNudgePosition("x", topView ? -0.1 : -0.4)}
                  title="Move Left"
                >
                  ◀ Left
                </button>
                <button
                  className="nudge-btn"
                  onClick={() => handleNudgePosition("x", topView ? 0.1 : 0.4)}
                  title="Move Right"
                >
                  Right ▶
                </button>
              </div>
              <button
                className="nudge-btn"
                onClick={() => handleNudgePosition("z", topView ? 0.1 : 0.4)}
                title="Move Backward"
              >
                ▼ Backward
              </button>
            </div>
          </div>
          {topView && placementNotice && <p className="top-view-position-note" role="status">{placementNotice}</p>}

          {/* Rotation Controls */}
          <div className="control-row-group">
            <span className="control-label">Rotation</span>
            <div className="rotation-btn-group">
              <button
                className="rotate-btn"
                onClick={() => handleRotate(-Math.PI / 4)}
              >
                ↺ -45°
              </button>
              <button
                className="rotate-btn"
                onClick={() => handleRotate(Math.PI / 4)}
              >
                ↻ +45°
              </button>
              <button
                className="rotate-btn"
                onClick={() => handleRotate(Math.PI / 2)}
              >
                ↷ 90° Turn
              </button>
            </div>
          </div>

          {/* Scale Presets */}
          <div className="control-row-group">
            <span className="control-label">Size Scale</span>
            <div className="scale-btn-group">
              {[
                { label: "Compact", factor: 0.8 },
                { label: "Normal", factor: 1.0 },
                { label: "Spacious", factor: 1.25 },
              ].map((s) => {
                const currentFactor = selectedFurniture.scale?.[0] || 1;
                const isSelected = Math.abs(currentFactor - s.factor) < 0.05;
                return (
                  <button
                    key={s.label}
                    className={`scale-pill ${isSelected ? "active" : ""}`}
                    onClick={() => handleSetScale(s.factor)}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color & Material */}
          <div className="control-row-group">
            <span className="control-label">Material & Color</span>
            <div className="furniture-color-row">
              {[{ name: "Original Color", hex: FURNITURE_CATALOG.find((entry) => entry.type === selectedFurniture.type)?.defaultColor },
                ...FURNITURE_FABRIC_COLORS].filter((col) => col.hex).map((col) => {
                const isCurrent =
                  selectedFurniture.color?.toLowerCase() === col.hex.toLowerCase();
                return (
                  <button
                    key={col.name}
                    className={`furn-color-dot ${isCurrent ? "active" : ""}`}
                    style={{ backgroundColor: col.hex }}
                    onClick={() => handleColorChange(col.hex)}
                    title={col.name}
                    aria-label={col.name}
                    aria-pressed={isCurrent}
                  />
                );
              })}
            </div>
            <label className="catalog-custom-color">
              Custom color
              <input type="color" aria-label="Custom furniture color"
                value={/^#[0-9a-f]{6}$/i.test(selectedFurniture.color) ? selectedFurniture.color : "#ffffff"}
                onChange={(event) => handleColorChange(event.target.value)} />
            </label>
          </div>

          {FURNITURE_CATALOG.find((entry) => entry.type === selectedFurniture.type)?.switchable && (
            <div className="control-row-group">
              <span className="control-label">Device Power</span>
              <button type="button" className="catalog-power-btn"
                aria-pressed={selectedFurniture.options?.powerOn !== false}
                onClick={() => updateFurniture(selectedFurniture.id, {
                  options: { ...selectedFurniture.options, powerOn: selectedFurniture.options?.powerOn === false },
                })}>
                {selectedFurniture.options?.powerOn === false ? "Off" : "On"}
              </button>
            </div>
          )}

          {/* Delete Action */}
          <div className="panel-footer-actions">
            <button
              className="action-btn danger"
              onClick={() => {
                removeFurniture(selectedFurniture.id);
                setActiveTab("add");
              }}
            >
              🗑️ Delete Item
            </button>
          </div>
        </div>
      )}

      {/* Placed Items Quick Selector */}
      {furniture.length > 0 && (
        <div className="placed-furniture-strip">
          <span className="strip-title">Placed Items:</span>
          <div className="strip-items-scroll">
            {furniture.map((item, idx) => (
              <button
                key={item.id}
                className={`strip-item-tag ${
                  item.id === selectedFurnitureId ? "selected" : ""
                }`}
                onClick={() => {
                  selectFurniture(item.id);
                  setActiveTab("edit");
                }}
              >
                #{idx + 1} {item.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
