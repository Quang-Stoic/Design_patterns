import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { api } from "../api/client";

export type SeatStatus = "available" | "held" | "booked";
export type Seat = { seatNo: string; seatType: string; status: SeatStatus };
export type Combo = {
  _id: string;
  name: string;
  price: number;
  items: { name: string; qty: number }[];
};
export type PricingLine = { code: string; label: string; amount: number };
export type PricingResult = {
  lines: PricingLine[];
  subtotal: number;
  total: number;
};

type State = {
  showtimeId?: string;
  room?: { rows: number; cols: number; aisles: number[] };
  seats: Seat[];
  selected: string[];
  combos: Combo[];
  picks: Record<string, number>;
  price?: PricingResult;
  hold?: { holdId: string; expiresAt: string };
  paymentId?: string;
  paid?: boolean;
  paying?: boolean;
  loading: boolean;
  error?: string;
};

const initial: State = {
  seats: [],
  selected: [],
  combos: [],
  picks: {},
  loading: false,
};

export const fetchSeatMap = createAsyncThunk<
  {
    map: {
      showtimeId: string;
      room: { rows: number; cols: number; aisles: number[] };
      seats: Seat[];
      basePrice?: number;
      startAt?: string;
    };
    combos: Combo[];
  },
  string
>("seat/fetchSeatMap", async (showtimeId) => {
  const { data: map } = await api.get(`/showtimes/${showtimeId}/seats`);
  const { data: combos } = await api.get("/combos");
  return { map, combos: combos as Combo[] };
});

export const previewPrice = createAsyncThunk(
  "seat/preview",
  async (_: void, { getState }) => {
    const s = (getState() as any).seat as State;
    if (!s.showtimeId) return;
    const body = {
      showtimeId: s.showtimeId,
      seatNos: s.selected,
      combos: Object.entries(s.picks)
        .filter(([, q]) => q > 0)
        .map(([comboId, quantity]) => ({ comboId, quantity })),
      userTier: "VIP",
    };
    const { data } = await api.post("/pricing/preview", body);
    return data as PricingResult;
  }
);

export const holdSeats = createAsyncThunk(
  "seat/hold",
  async (_: void, { getState, rejectWithValue }) => {
    const s = (getState() as any).seat as State;
    if (!s.showtimeId || s.selected.length === 0)
      return rejectWithValue("No seats selected");
    const { data } = await api.post("/bookings/hold", {
      userId: "demo-user",
      showtimeId: s.showtimeId,
      seatNos: s.selected,
      ttlSec: 120,
    });
    return data as { holdId: string; expiresAt: string };
  }
);

export const createPayment = createAsyncThunk(
  "seat/createPayment",
  async (_: void, { getState, rejectWithValue }) => {
    const s = (getState() as any).seat as State;
    if (!s.hold || !s.price) return rejectWithValue("Need hold & price first");
    const { data } = await api.post("/payments/create", {
      userId: "demo-user",
      holdId: s.hold.holdId,
      amount: s.price.total,
    });
    return data as { paymentId: string; payUrl: string; providerTxnId: string };
  }
);

export const completePayment = createAsyncThunk(
  "seat/completePayment",
  async (_: void, { getState, rejectWithValue }) => {
    const s = (getState() as any).seat as State;
    if (!s.paymentId) return rejectWithValue("No paymentId");
    const { data } = await api.post("/payments/mock/complete", {
      paymentId: s.paymentId,
    });
    return data as { ok: boolean };
  }
);

export const confirmBooking = createAsyncThunk(
  "seat/confirm",
  async (_: void, { getState, rejectWithValue }) => {
    const s = (getState() as any).seat as State;
    if (!s.hold || !s.price) return rejectWithValue("Need hold & price first");
    const body = {
      userId: "demo-user",
      holdId: s.hold.holdId,
      total: s.price.total,
      combos: Object.entries(s.picks)
        .filter(([, q]) => q > 0)
        .map(([comboId, quantity]) => ({ comboId, quantity })),
    };
    const { data } = await api.post("/bookings/confirm", body);
    return data as { bookingId: string };
  }
);

const slice = createSlice({
  name: "seat",
  initialState: initial,
  reducers: {
    applySeatUpdates(
      state,
      action: PayloadAction<{ seatNo: string; status: SeatStatus }[]>
    ) {
      const m = new Map(action.payload.map((c) => [c.seatNo, c.status]));
      state.seats = state.seats.map((s) =>
        m.has(s.seatNo) ? { ...s, status: m.get(s.seatNo)! } : s
      );
    },
    toggleSeat(state, action: PayloadAction<string>) {
      const no = action.payload;
      const s = state.seats.find((x) => x.seatNo === no);
      if (!s || s.status !== "available") return;
      state.selected = state.selected.includes(no)
        ? state.selected.filter((x) => x !== no)
        : [...state.selected, no];
    },
    setPick(state, action: PayloadAction<{ comboId: string; qty: number }>) {
      const { comboId, qty } = action.payload;
      state.picks[comboId] = Math.max(0, qty);
    },
    clearPrice(state) {
      state.price = undefined;
    },
    resetFlow(state) {
      state.selected = [];
      state.picks = {};
      state.price = undefined;
      state.hold = undefined;
      state.paymentId = undefined;
      state.paid = false;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchSeatMap.pending, (s) => {
      s.loading = true;
      s.error = undefined;
    })
      .addCase(fetchSeatMap.fulfilled, (s, { payload }) => {
        s.loading = false;
        s.showtimeId = payload.map.showtimeId;
        s.room = payload.map.room;
        s.seats = payload.map.seats;
        s.selected = [];
        s.combos = payload.combos;
      })
      .addCase(fetchSeatMap.rejected, (s, a) => {
        s.loading = false;
        s.error = String(a.error.message || a.payload);
      })
      .addCase(previewPrice.fulfilled, (s, { payload }) => {
        if (payload) s.price = payload;
      })
      .addCase(holdSeats.fulfilled, (s, { payload }) => {
        s.hold = payload;
      })
      .addCase(createPayment.pending, (s) => {
        s.paying = true;
      })
      .addCase(createPayment.fulfilled, (s, { payload }) => {
        s.paying = false;
        s.paymentId = payload.paymentId;
      })
      .addCase(createPayment.rejected, (s) => {
        s.paying = false;
      })
      .addCase(completePayment.fulfilled, (s) => {
        s.paid = true;
      });
  },
});

export const { applySeatUpdates, toggleSeat, setPick, clearPrice, resetFlow } =
  slice.actions;
export default slice.reducer;
