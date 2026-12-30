import { createContext, useContext, useState } from 'react';

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const [selected, setSelected] = useState([]);

  const togglePolicy = (policy) => {
    setSelected((prev) => {
      const exists = prev.some((p) => p._id === policy._id);
      if (exists) return prev.filter((p) => p._id !== policy._id);
      if (prev.length >= 4) return prev;
      return [...prev, { _id: policy._id, name: policy.name, provider: policy.provider }];
    });
  };

  const removePolicy = (id) => setSelected((prev) => prev.filter((p) => p._id !== id));
  const clear = () => setSelected([]);
  const isSelected = (id) => selected.some((p) => p._id === id);

  return (
    <CompareContext.Provider value={{ selected, togglePolicy, removePolicy, clear, isSelected }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
