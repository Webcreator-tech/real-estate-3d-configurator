import React, { useEffect, useRef, useState } from "react";
import { encodeCustomizationConfig, useCustomization } from "../../state/customization";

async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continue to the DOM fallback for browsers without clipboard permission.
    }
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  field.focus();
  field.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  field.remove();
  return copied;
}

export default function ShareLinkButton() {
  const {
    wallColors,
    wallFinish,
    floorFinish,
    furniture,
    ceilingVisible,
    lightingPreset,
    advancedLighting,
  } = useCustomization();
  const [feedback, setFeedback] = useState("");
  const feedbackTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(feedbackTimer.current), []);

  const handleShare = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("config", encodeCustomizationConfig({
      wallColors,
      wallFinish,
      floorFinish,
      furniture,
      ceilingVisible,
      lightingPreset,
      advancedLighting,
    }));

    const copied = await copyToClipboard(url.toString());
    setFeedback(copied ? "Link Copied!" : "Copy failed");
    window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setFeedback(""), 2200);
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-live="polite"
      style={{
        position: "fixed",
        top: 72,
        left: 24,
        zIndex: 1000,
        padding: "9px 14px",
        border: "1px solid rgba(255,255,255,0.22)",
        borderRadius: 10,
        background: "rgba(15,23,42,0.92)",
        color: "#f8fafc",
        fontFamily: "inherit",
        fontSize: 13,
        fontWeight: 600,
        lineHeight: 1.2,
        boxShadow: "0 4px 16px rgba(0,0,0,0.24)",
        cursor: "pointer",
      }}
    >
      {feedback || "Share Link"}
    </button>
  );
}
