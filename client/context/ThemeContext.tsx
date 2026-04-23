import React, { createContext, useContext, useState, useEffect } from 'react';

interface ThemeContextType {
  womenMode: boolean;
  toggleWomenMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [womenMode, setWomenMode] = useState(false);

  const toggleWomenMode = () => {
    setWomenMode((prev) => !prev);
  };

  return (
    <ThemeContext.Provider value={{ womenMode, toggleWomenMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
