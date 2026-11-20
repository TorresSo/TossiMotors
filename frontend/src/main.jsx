import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import VehiclePage from './pages/VehiclePage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import PhotoCreditsPage from './pages/PhotoCreditsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { AuthProvider, RequireAdmin } from './auth/AuthContext.jsx';
import { AdminLayout, AdminIndex, AdminQueriesPage, AdminQueryPage } from './pages/AdminQueriesPage.jsx';
import { RegisterPage, ProfilePage, ForgotPasswordPage, ResetPasswordPage } from './pages/AccountPages.jsx';
import AdminCategoriesPage from './pages/AdminCategoriesPage.jsx';
import { AdminVehiclesPage, AdminVehiclePage } from './pages/AdminVehiclesPage.jsx';
import AdminBusinessPage from './pages/AdminBusinessPage.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter><AuthProvider><Routes><Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path="nosotros" element={<AboutPage />} />
      <Route path="vehiculos" element={<CatalogPage />} />
      <Route path="vehiculos/:id" element={<VehiclePage />} />
      <Route path="contacto" element={<ContactPage />} />
      <Route path="creditos-fotos" element={<PhotoCreditsPage />} />
      <Route path="registro" element={<RegisterPage />} /><Route path="recuperar" element={<ForgotPasswordPage />} /><Route path="restablecer" element={<ResetPasswordPage />} />
      <Route path="ingresar" element={<LoginPage />} />
      <Route element={<RequireAdmin />}><Route path="admin" element={<AdminLayout />}>
        <Route index element={<AdminIndex />} /><Route path="comercio" element={<AdminBusinessPage />} /><Route path="vehiculos" element={<AdminVehiclesPage />} /><Route path="vehiculos/nuevo" element={<AdminVehiclePage create />} /><Route path="vehiculos/:id" element={<AdminVehiclePage />} /><Route path="categorias" element={<AdminCategoriesPage />} /><Route path="perfil" element={<ProfilePage />} /><Route path="usuarios/nuevo" element={<RegisterPage admin />} />
        <Route path="consultas" element={<AdminQueriesPage />} />
        <Route path="consultas/:id" element={<AdminQueryPage />} />
      </Route></Route>
      <Route path="*" element={<section className="welcome"><h1>Página no encontrada</h1><Link to="/">Volver al inicio</Link></section>} />
    </Route></Routes></AuthProvider></BrowserRouter>
  </React.StrictMode>,
);
