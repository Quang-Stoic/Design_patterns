import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import { Link } from "react-router-dom";

export default function Home() {
  const [movies, setMovies] = useState<any[]>([]);
  const [showtimes, setShowtimes] = useState<Record<string, any[]>>({});

  useEffect(() => {
    api.get("/movies").then((r) => setMovies(r.data));
  }, []);

  const loadShowtimes = async (movieId: string) => {
    const { data } = await api.get("/showtimes", { params: { movieId } });
    setShowtimes((s) => ({ ...s, [movieId]: data }));
  };

  return (
    <div className="home">
      <h2>Phim</h2>
      <div className="grid">
        {movies.map((m) => (
          <div key={m._id} className="card">
            <div className="title">{m.title}</div>
            <button onClick={() => loadShowtimes(m._id)}>Xem suất chiếu</button>
            <div className="slots">
              {(showtimes[m._id] || []).map((st) => (
                <Link className="slot" key={st._id} to={`/showtimes/${st._id}`}>
                  {new Date(st.startAt).toLocaleString()}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
