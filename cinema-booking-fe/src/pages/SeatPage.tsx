import React, { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import SeatGrid from "../components/SeatGrid";
import ComboPicker from "../components/ComboPicker";
import PricePanel from "../components/PricePanel";

import type { AppDispatch, RootState } from "../store";
import {
  fetchSeatMap,
  applySeatUpdates,
  toggleSeat,
  setPick,
  previewPrice,
  holdSeats,
  createPayment,
  completePayment,
  confirmBooking,
  clearPrice,
  resetFlow,
} from "../store/seatSlice";

import { connectSeatSocket, disconnectSeatSocket } from "../ws/seatSocket";

export default function SeatPage() {
  const { id } = useParams();
  const d = useDispatch<AppDispatch>();
  const s = useSelector((st: RootState) => st.seat);

  useEffect(() => {
    if (!id) return;
    d(fetchSeatMap(id));
    const base = import.meta.env.VITE_API_URL || "http://localhost:3000";
    connectSeatSocket(base, id, (changes) => d(applySeatUpdates(changes)));
    return () => {
      disconnectSeatSocket();
      d(resetFlow());
    };
  }, [id]);

  useEffect(() => {
    if (s.selected.length > 0 || Object.values(s.picks).some((q) => q > 0))
      d(previewPrice());
    else d(clearPrice());
  }, [s.selected, s.picks]);

  const showError = (e: any) => {
    const msg =
      e?.response?.data?.message || e?.message || "Lỗi không xác định";
    const missing = e?.response?.data?.missing;
    alert(missing ? `${msg}: ${missing.join(", ")}` : msg);
  };

  const payAndConfirm = async () => {
    try {
      if (!s.price) await d(previewPrice()).unwrap();
      if (!s.hold) await d(holdSeats()).unwrap();
      await d(createPayment()).unwrap();
      await d(completePayment()).unwrap();
      await d(confirmBooking()).unwrap();
    } catch (e) {
      showError(e);
    }
  };

  if (!s.room) return <div style={{ padding: 24 }}>Đang tải...</div>;

  return (
    <div className="seat-page">
      <div>
        <h2>Chọn ghế</h2>
        <SeatGrid
          rows={s.room.rows}
          cols={s.room.cols}
          aisles={s.room.aisles}
          seats={s.seats}
          selected={s.selected}
          onToggle={(no) => d(toggleSeat(no))}
        />
        <div style={{ marginTop: 12 }}>
          <button
            onClick={() => d(holdSeats())}
            disabled={s.selected.length === 0}
          >
            Giữ ghế
          </button>
          <button
            onClick={async () => {
              try {
                await d(holdSeats()).unwrap();
              } catch (e) {
                showError(e);
              }
            }}
            disabled={(!s.selected.length && !s.hold) || !!s.paying}
            style={{ marginLeft: 8 }}
          >
            Thanh toán (mock) + Xác nhận
          </button>
          {s.hold && (
            <span style={{ marginLeft: 12 }}>
              Hold tới: {new Date(s.hold.expiresAt).toLocaleTimeString()}
            </span>
          )}
          {s.paid && <span style={{ marginLeft: 12 }}>Đã thanh toán ✔</span>}
        </div>
      </div>

      <div>
        <ComboPicker
          combos={s.combos}
          picks={s.picks}
          onChange={(id, qty) => d(setPick({ comboId: id, qty }))}
        />
        {s.price && <PricePanel lines={s.price.lines} total={s.price.total} />}
      </div>
    </div>
  );
}
