# TODO List

## 🚀 High Priority

## 📊 Features

- [ ] Possibility run server on Linux PC and independent on Windows or language version
- [ ] GPU monitoring setup for AMD cards

## 🐛 Bugs

- [ ] Display servers by config not by data for possibility restart server
- [ ] Wrong CPU frequency - is not updated or is without boost
- [ ] Better opening/closing animation and space of extended data in metric card
- [ ] Removing nvidiaIndex and interfaceIndex from /static request if possible

## 🔧 Improvements

- [ ] Add unit tests for hardware modules (hardware-static.ps1, hardware-smart.ps1, hardware-dynamic.ps1)

## 📝 Documentation

- [ ] Add video tutorial
- [ ] Create troubleshooting FAQ

## 💡 Ideas

- [ ] Google Calendar integration
- [ ] Weather integration (Open-Meteo API)
- [ ] Email/notification alerts
- [ ] Export data to CSV/JSON
- [ ] Docker container for easier deployment
- [ ] REST API rate limiting implementation
- [ ] Add system alerts/thresholds

## ✅ Completed

- [x] Adding restart server button
- [x] Storing opening chart and extended for more independent PCs
- [x] Correct data in charts for all metric cards
- [x] Add empty entry into history or graph when data are not available for preserving timeline
- [x] Add retry logic with exponential backoff when error occured
- [x] Improve error handling in Monitor.tsx
- [x] Hold historical data and display in charts (use a library like Chart.js or Recharts)
- [x] Optimize data update performance
- [x] Add all new data into config and translations
- [x] Add network statistics to hardware monitoring
- [x] Define and tooltip percentual values in metric header
- [x] Add copyright into footer or header
- [x] Hide unnecessary values and better GUI
- [x] Transform temperature to Farenheit too like C/F
- [x] Manual configuration and transformation functions for all type of fields
- [x] Add more languages (English, Czech, German)
- [x] Implement multi-PC monitoring view (tabs, collapsible, some visual blocks)
- [x] New mobile-responsive design
- [x] Translate all comments and documentation to English
- [x] Implement i18n with Czech and English support
- [x] Add dark/light theme switching
- [x] Create configurable refresh intervals
- [x] Restructure to monorepo format
- [x] Integrate PowerShell monitoring scripts

---

## Notes

- Keep tasks specific and actionable
- Move completed items to the bottom ✅ section
- Add dates for time-sensitive tasks
- Use labels: 🚀 urgent, 🐛 bug, 💡 idea, 📝 docs

