import { Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home";
import SeatPage from "./pages/SeatPage";

export default function App() {
  return (
    <div className="app">
      <header>
        <Link to="/">Cinema</Link>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/showtimes/:id" element={<SeatPage />} />
      </Routes>
    </div>
  );
}
