import React from "react";
import { createRoot } from "react-dom/client";
import { Popup, Panel } from "../../../../packages/ui/Popup";
import { useMiqat } from "../../../../packages/ui/useMiqat";
import "../../../../packages/ui/shared.css";
// Opened in a full tab to ask for the location. See Locate in packages/ui.
if (location.search) document.documentElement.classList.add("in-tab");
function App() {
  const m = useMiqat(true);
  React.useEffect(() => {
    if (location.search === "?locate") m.open("city");
  }, []);
  if (!m.ready) return null;
  return (
    <main
      className={m.p.h12 ? "twelve" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") m.open("");
      }}
    >
      {m.panel ? <Panel m={m} /> : <Popup m={m} />}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
