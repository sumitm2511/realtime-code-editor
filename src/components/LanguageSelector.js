import React from 'react';
import { LANGUAGES } from '../languages';
import './LanguageSelector.css';

export const LanguageSelector = ({ value, onChange }) => {
  return (
    <div className="languageSelector">
      <label htmlFor="language">Language</label>
      <select id="language" value={value} onChange={(e) => onChange(e.target.value)}>
        {LANGUAGES.map((lang) => (
          <option key={lang.id} value={lang.id}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LanguageSelector;