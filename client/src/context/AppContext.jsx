import React, { createContext, useContext, useEffect, useState } from "react";
import { TRANSLATIONS } from "../i18n/translations";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem("lang") || "uz");
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  const [newYear, setNewYear] = useState(() => localStorage.getItem("newYear") === "true");
  const [masters, setMasters] = useState([]);
  const [services, setServices] = useState([]);
  const [timeSlots, setTimeSlots] = useState([
    "09:00", "10:00", "11:00", "12:00",
    "13:00", "14:00", "15:00", "16:00",
    "17:00", "18:00", "19:00", "20:00",
  ]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    localStorage.setItem("lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("newYear", String(newYear));
    document.documentElement.setAttribute("data-newyear", String(newYear));
  }, [newYear]);

  const fetchMasters = () => {
    return fetch("/api/masters")
      .then((res) => res.json())
      .then((data) => {
        if (data.masters) setMasters(data.masters);
        if (data.services) setServices(data.services);
        if (data.timeSlots) setTimeSlots(data.timeSlots);
      })
      .catch((err) => console.error("Failed to fetch /api/masters", err))
      .finally(() => setLoadingData(false));
  };

  useEffect(() => {
    fetchMasters();
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  const toggleNewYear = () => setNewYear((prev) => !prev);
  const t = TRANSLATIONS[lang] || TRANSLATIONS.uz;

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        theme,
        toggleTheme,
        newYear,
        toggleNewYear,
        t,
        masters,
        services,
        timeSlots,
        loadingData,
        refreshMasters: fetchMasters,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
