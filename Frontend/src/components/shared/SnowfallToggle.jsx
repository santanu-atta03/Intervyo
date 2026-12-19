import { useState } from "react";
import Snowfall from "react-snowfall";
import { Snowflake } from "lucide-react";
import "./SnowfallToggle.css";

const STORAGE_KEY = "intervyo-snowfall-enabled";

function SnowfallToggle() {
  const [enabled, setEnabled] = useState(
    () => window.localStorage.getItem(STORAGE_KEY) !== "false",
  );

  const toggleSnowfall = () => {
    const nextEnabled = !enabled;
    window.localStorage.setItem(STORAGE_KEY, String(nextEnabled));
    setEnabled(nextEnabled);
  };

  return (
    <>
      {enabled && (
        <Snowfall
          snowflakeCount={100}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            pointerEvents: "none",
            zIndex: 20,
          }}
        />
      )}
      <button
        type="button"
        className="snowfall-toggle"
        aria-label={`Turn snowfall ${enabled ? "off" : "on"}`}
        aria-pressed={enabled}
        onClick={toggleSnowfall}
        title={`Turn snowfall ${enabled ? "off" : "on"}`}
      >
        <Snowflake size={18} aria-hidden="true" />
        <span>Snow {enabled ? "on" : "off"}</span>
      </button>
    </>
  );
}

export default SnowfallToggle;
