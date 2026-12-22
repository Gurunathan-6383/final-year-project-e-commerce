import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, adminAPI, settingsAPI } from '../services/api';
import { BRAND } from '../data/site';
import { ANNOUNCEMENT_DEFAULTS, toAnnouncementPayload } from '../utils/announcement';
const AuthContext = createContext();
const LEGACY_MAP_EMBED = 'Anna%20University';
const MADURAI_MAP_EMBED = 'https://www.google.com/maps?q=Simmakkal%2C%20Madurai%2C%20Tamil%20Nadu&output=embed';
const normalizeSettings = (incoming = {}) => {
  const next = { ...incoming };
  if (!next.company_name || /s3 technologies/i.test(next.company_name)) next.company_name = BRAND.name;
  if (!next.company_tagline || /trusted partner/i.test(next.company_tagline)) next.company_tagline = BRAND.tagline;
  if (!next.contact_email || /s3technologies/i.test(next.contact_email)) next.contact_email = BRAND.email;
  if (!next.support_email || /s3technologies/i.test(next.support_email)) next.support_email = BRAND.supportEmail;
  if (!next.office_address || /innovation hub|anna university campus/i.test(next.office_address)) next.office_address = BRAND.address;
  if (!next.upi_payee_name || /s3 technologies/i.test(next.upi_payee_name)) next.upi_payee_name = BRAND.shortName;
  if (next.google_map_embed?.includes(LEGACY_MAP_EMBED)) next.google_map_embed = MADURAI_MAP_EMBED;
  return { ...next, ...toAnnouncementPayload(next) };
};
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('s3_user_token'));
  const [admin, setAdmin] = useState(null);
  const [adminToken, setAdminToken] = useState(localStorage.getItem('s3_admin_token'));
  const [settings, setSettings] = useState({
    company_name: BRAND.name,
    company_tagline: BRAND.tagline,
    contact_phone: BRAND.phone,
    contact_phone_alt: `+91 ${BRAND.phone}`,
    whatsapp_number: BRAND.whatsapp,
    contact_email: BRAND.email,
    support_email: BRAND.supportEmail,
    office_address: BRAND.address,
    upi_id: BRAND.upiId,
    upi_number: BRAND.phone,
    upi_payee_name: BRAND.shortName,
    ...ANNOUNCEMENT_DEFAULTS,
  });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await settingsAPI.get();
        if (res.data.success && res.data.settings) {
          setSettings(normalizeSettings(res.data.settings));
        }
      } catch (err) {
        console.error('Error loading settings:', err);
      }
    };
    fetchSettings();
  }, []);
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const res = await authAPI.getMe();
        if (res.data.success) {
          setUser(res.data.user);
        } else {
          logout();
        }
      } catch (err) {
        console.error('Failed to authenticate student token:', err);
        logout();
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [token]);
  useEffect(() => {
    if (adminToken) {
      const savedAdmin = localStorage.getItem('s3_admin_info');
      if (savedAdmin) {
        try {
          setAdmin(JSON.parse(savedAdmin));
        } catch (e) {
          adminLogout();
        }
      }
    }
  }, [adminToken]);
  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    if (res.data.success) {
      localStorage.setItem('s3_user_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data;
    }
    throw new Error(res.data.message || 'Login failed');
  };
  const register = async (formData) => {
    const res = await authAPI.register(formData);
    if (res.data.success) {
      localStorage.setItem('s3_user_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data;
    }
    throw new Error(res.data.message || 'Registration failed');
  };
  const logout = () => {
    localStorage.removeItem('s3_user_token');
    setToken(null);
    setUser(null);
  };
  const updateProfile = async (formData) => {
    const res = await authAPI.updateProfile(formData);
    if (res.data.success) {
      setUser(res.data.user);
      return res.data;
    }
    throw new Error(res.data.message || 'Update profile failed');
  };
  const adminLogin = async (email, password) => {
    const res = await adminAPI.login({ email, password });
    if (res.data.success) {
      localStorage.setItem('s3_admin_token', res.data.token);
      localStorage.setItem('s3_admin_info', JSON.stringify(res.data.admin));
      setAdminToken(res.data.token);
      setAdmin(res.data.admin);
      return res.data;
    }
    throw new Error(res.data.message || 'Admin login failed');
  };
  const adminLogout = () => {
    localStorage.removeItem('s3_admin_token');
    localStorage.removeItem('s3_admin_info');
    setAdminToken(null);
    setAdmin(null);
  };
  const refreshSettings = async () => {
    try {
      const res = await settingsAPI.get();
      if (res.data.success && res.data.settings) {
        setSettings(normalizeSettings(res.data.settings));
      }
    } catch (err) {
      console.error(err);
    }
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateProfile,
        admin,
        adminToken,
        isAdmin: !!admin,
        adminLogin,
        adminLogout,
        settings,
        refreshSettings,
        loading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
export const useAuth = () => useContext(AuthContext);
