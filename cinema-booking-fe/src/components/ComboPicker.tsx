import React from "react";

type Combo = {
  _id: string;
  name: string;
  price: number;
  items: { name: string; qty: number }[];
};
export default function ComboPicker({
  combos,
  picks,
  onChange,
}: {
  combos: Combo[];
  picks: Record<string, number>;
  onChange: (comboId: string, qty: number) => void;
}) {
  return (
    <div className="combos">
      <h3>Combo</h3>
      {combos.map((c) => (
        <div key={c._id} className="combo">
          <div style={{ fontWeight: 600 }}>{c.name}</div>
          <div>{c.items.map((i) => `${i.name} x${i.qty}`).join(" + ")}</div>
          <div>{c.price.toLocaleString()}đ</div>
          <div>
            <button
              onClick={() =>
                onChange(c._id, Math.max(0, (picks[c._id] || 0) - 1))
              }
            >
              -
            </button>
            <span style={{ padding: "0 8px" }}>{picks[c._id] || 0}</span>
            <button onClick={() => onChange(c._id, (picks[c._id] || 0) + 1)}>
              +
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
