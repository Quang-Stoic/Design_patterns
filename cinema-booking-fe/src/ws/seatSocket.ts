import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectSeatSocket(
  baseUrl: string,
  showtimeId: string,
  onUpdate: (
    changes: { seatNo: string; status: 'available' | 'held' | 'booked' }[],
  ) => void,
) {
  if (socket) socket.disconnect();
  socket = io(`${baseUrl}/seat`, { query: { showtimeId } });
  socket.on(
    'seat.updated',
    (payload: {
      showtimeId: string;
      changes: { seatNo: string; status: any }[];
    }) => {
      onUpdate(payload.changes as any);
    },
  );
}

export function disconnectSeatSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
