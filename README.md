# FinStat Pro – Financial & Statistics Calculator

Aplikacion React + TypeScript për ushtrime financiare dhe statistikore. Llogaritjet kryhen lokalisht në browser; historiku ruhet në `localStorage`.

## Instalimi
1. Instalo Node.js LTS (https://nodejs.org/).
2. Shpaketo projektin dhe hape folderin `finstat-pro` në VS Code.
3. Hap terminalin në folderin e projektit dhe ekzekuto:

```bash
npm install
npm run dev
```

4. Hape adresën që shfaq Vite, zakonisht `http://localhost:5173`.

## Build për publikim
```bash
npm run build
npm run preview
```
Folderi `dist/` mund të publikohet në Vercel, Netlify ose çdo host statik. Për Vercel: ngarko projektin në GitHub, pastaj në Vercel zgjidh **Add New → Project → Import Git Repository**. Përdor Build Command `npm run build` dhe Output Directory `dist`. Konfigurimi `vercel.json` është përfshirë.

## Përdorimi
- Zgjidh kategorinë në menynë anësore.
- Zgjidh formulën nga Formula Library.
- Plotëso fushat; për seri të dhënash dhe cash flows përdor presje, p.sh. `120, 140, 160`.
- Kliko Llogarit rezultatin.
- Përdor ikonat për kopjim dhe eksport PDF.
- History ruhet në pajisjen aktuale; nuk ka llogari ose server.

## Sqarime matematikore dhe kufizime të versionit
- Normat futen në përqindje (p.sh. 8 për 8%). PV/FV/annuities presin normë për periudhë; Loan Payments konverton normën vjetore në mujore.
- NPV/IRR përdorin cash flows në fund të periudhës. IRR zgjidhet me biseksion në një interval numerik të kufizuar; për cash flows jo-konvencionale mund të ketë më shumë se një IRR.
- Varianca dhe devijimi standard janë për kampion si parazgjedhje. Për variancë popullate, fusha `population` mund të vendoset në `yes` në modelin e kalkulatorit; UI i thjeshtë nuk e ekspozon ende këtë opsion.
- Percentilet përdorin interpolim linear (metoda Type 7). Normal CDF përdor një aproksimim numerik të funksionit erf.
- Disa tema të kërkuara si Bond valuation/yield, discounted payback, average rate of return, testet t/Z/chi-square dhe testimi formal i hipotezave janë të listuara në kërkesë, por nuk janë përfshirë ende si kalkulatorë aktivë në këtë version. Mos i përdor për vlerësime akademike pa implementim dhe verifikim shtesë.
- Për rezultate akademike, verifiko konventat e lëndës (frekuenca, pagesa në fillim/fund, sample/population, metoda e kuartileve, taksat dhe shenjat e cash flow).
