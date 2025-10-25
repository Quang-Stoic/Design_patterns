import React from "react";

type Props = {
  rows: number;
  cols: number;
  aisles: number[];
  seats: {
    seatNo: string;
    seatType: string;
    status: "available" | "held" | "booked";
  }[];
  selected: string[];
  onToggle: (seatNo: string) => void;
};

export default function SeatGrid({
  rows,
  cols,
  aisles,
  seats,
  selected,
  onToggle,
}: Props) {
  const letter = (i: number) => String.fromCharCode("A".charCodeAt(0) + i);
  const map = new Map(seats.map((s) => [s.seatNo, s]));

  const cells = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 1; c <= cols; c++) {
      const no = `${letter(r)}${c}`;
      const s = map.get(no);
      const isSelected = selected.includes(no);
      const cls = [
        "seat",
        s?.status || "available",
        s?.seatType?.toLowerCase() || "standard",
        isSelected ? "selected" : "",
      ].join(" ");
      row.push(
        <button
          key={no}
          className={cls}
          onClick={() => onToggle(no)}
          disabled={!s || s.status !== "available"}
        >
          {no}
        </button>
      );
      if (aisles?.includes(c))
        row.push(<span key={`aisle-${r}-${c}`} className="aisle" />);
    }
    cells.push(
      <div className="row" key={r}>
        {row}
      </div>
    );
  }

  return <div className="seat-grid">{cells}</div>;
}
