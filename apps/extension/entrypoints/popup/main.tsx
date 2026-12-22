import React from "react";
import { createRoot } from "react-dom/client";
import { Popup, Panel, timesClosed } from "../../../../packages/ui/Popup";
import { useMiqat } from "../../../../packages/ui/useMiqat";
import "../../../../packages/ui/shared.css";
// Opened in a full tab to ask for the location. See Locate in packages/ui.
document.documentElement.classList.add(
  location.search ? "in-tab" : "in-window",
);
function App() {
  const m = useMiqat(true);
  React.useEffect(() => {
    if (location.search === "?locate") m.open("city");
  }, []);
  if (!m.ready)
    return <div className={"popup " + (timesClosed() ? "closed" : "")} />;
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
