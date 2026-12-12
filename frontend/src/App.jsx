import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Verify from "./pages/Verify";
import Report from "./pages/Report";
import Authorities from "./pages/Authorities";
import Dashboard from "./pages/Dashboard";
import AddProduct from "./pages/AddProduct";
import ProductDetails from "./pages/ProductDetails";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <Routes>
      {/* Raporti PDF – pa menu, gati për printim */}
      <Route path="report/:code" element={<Report />} />

      <Route element={<Layout />}>
        {/* Faqe publike */}
        <Route index element={<Home />} />
        <Route path="verify/:code" element={<Verify />} />
        <Route path="authorities" element={<Authorities />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Faqe vetëm për përdorues të kyçur */}
        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products/new" element={<AddProduct />} />
          <Route path="products/:code" element={<ProductDetails />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}