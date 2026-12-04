
import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Restaurantes from "./pages/Restaurantes";
import Cultura from "./pages/Cultura";
import Lazer from "./pages/Lazer";
import "./App.css";

export default function App() {
  return (
    <>
      <Header />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/Restaurantes" element={<Restaurantes />} />
          <Route path="/cultura" element={<Cultura />} />
          <Route path="/lazer" element={<Lazer />} />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

