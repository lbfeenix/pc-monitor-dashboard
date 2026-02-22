# i18n (Internationalization) - Documentation

## 📚 Overview

This project uses **react-i18next** for multi-language support.

## 🌍 Supported Languages

- 🇨🇿 **Čeština** (cs)
- 🇬🇧 **English** (en)
- DE **Deutsch** (de)

## 📁 File Structure

```
src/
├── i18n/
│   ├── config.ts          # i18next configuration
│   └── locales/
│       ├── cs.json        # Czech translations
│       ├── en.json        # English translations
│       └── de.json        # Deutsch translations
└── components/Header/
    └── LanguageSwitcher.tsx  # Language switcher
```

## 🚀 How to Use Translations in Components

### 1. Import useTranslation hook
```typescript
import { useTranslation } from 'react-i18next';
```

### 2. Usage in Component
```typescript
const MyComponent = () => {
  const { t } = useTranslation();

  return (
    <div>
      <h1>{t('monitor.title')}</h1>
      <p>{t('monitor.loadingConfig')}</p>
    </div>
  );
};
```

## ➕ Adding a New Language

### 1. Create New Translation File
Create e.g. `src/i18n/locales/de.json`:
```json
{
  "monitor": {
    "title": "PC-Monitor",
    "loadingConfig": "Konfiguration wird geladen..."
  }
}
```

### 2. Add Language to Configuration
In file `src/i18n/config.ts`:
```typescript
import de from './locales/de.json';

i18n.init({
  resources: {
    en: { translation: en },
    cs: { translation: cs },
    de: { translation: de },  // Add new language
  },
  // ...
});
```

### 3. Update LanguageSwitcher
Add button for new language in `LanguageSwitcher.tsx`

## 🔑 Adding New Translation Keys

### 1. Add Key to All Language Files

**cs.json:**
```json
{
  "monitor": {
    "title": "PC Monitor",
    "newKey": "Nový text v češtině"
  }
}
```

**en.json:**
```json
{
  "monitor": {
    "title": "PC Monitor",
    "newKey": "New text in English"
  }
}
```

### 2. Use in Component
```typescript
{t('monitor.newKey')}
```

## 💡 Advanced Features

### Interpolation (inserting variables)
```json
{
  "welcome": "Welcome, {{name}}!"
}
```

```typescript
{t('welcome', { name: 'Jan' })}
// Output: "Welcome, Jan!"
```

### Pluralization
```json
{
  "items": "{{count}} item",
  "items_plural": "{{count}} items"
}
```

```typescript
{t('items', { count: 5 })}
// Output: "5 items"
```

### Change Language Programmatically
```typescript
const { i18n } = useTranslation();

// Change language
i18n.changeLanguage('cs');

// Get current language
const currentLang = i18n.language;
```

## 🎯 Language Detection

Language is automatically detected in this order:
1. **localStorage** - saved preferred language
2. **navigator** - browser settings
3. **fallback** - default language (en)

Preferred language is saved to localStorage on switch.

## 📝 Naming Conventions

- Klíče používají **tečkovou notaci**: `monitor.title`
- Soubory jazyků jsou v **ISO 639-1** formátu: `cs.json`, `en.json`
- Všechny klíče používají **camelCase**: `loadingConfig`, `errorMessage`

## 🔧 Užitečné příkazy

```bash
# Check for missing translations
npm run i18n:check  # (if configured)
```

## 📚 Further Resources

- [react-i18next dokumentace](https://react.i18next.com/)
- [i18next dokumentace](https://www.i18next.com/)
