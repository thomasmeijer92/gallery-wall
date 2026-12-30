import { useState } from "react";
import { PillSlider } from "./controls/PillSlider";

export function App() {
  const [total, setTotal] = useState(16);
  return (
    <div className="app">
      <main className="stage" aria-label="De muur" />
      <aside className="panel">
        <h1 className="panel-title">Gallery wall</h1>
        <PillSlider label="Aantal lijsten" value={total} min={5} max={26} unit="lijsten" onChange={setTotal} />
      </aside>
    </div>
  );
}
