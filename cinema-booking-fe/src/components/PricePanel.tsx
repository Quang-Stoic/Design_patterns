import React from "react";
type Line = { code: string; label: string; amount: number };
export default function PricePanel({
  lines,
  total,
}: {
  lines: Line[];
  total: number;
}) {
  return (
    <div className="price">
      <h3>Giá tạm tính</h3>
      <ul>
        {lines.map((l, i) => (
          <li key={i}>
            <span>{l.label}</span>
            <span>{l.amount.toLocaleString()}đ</span>
          </li>
        ))}
      </ul>
      <div className="total">
        <span>Tổng</span>
        <span>{total.toLocaleString()}đ</span>
      </div>
    </div>
  );
}
