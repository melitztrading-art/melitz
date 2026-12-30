# Nexta Chelavu

ചെലവ്, കടം, റിമൈൻഡർ എന്നിവയ്ക്കുള്ള iPhone ആപ്പ് (Expo / React Native). സെർവർ ഇല്ല; വിവരങ്ങൾ ഫോണിൽ മാത്രം.

## ഇൻസ്റ്റാൾ (Windows + Sideloadly)
1. GitHub → Actions → **Nexta Chelavu iOS** → ഏറ്റവും പുതിയ പച്ച റൺ → Artifacts → `NextaChelavu-ipa` ഡൗൺലോഡ് ചെയ്ത് unzip ചെയ്യുക.
2. iPhone USB-യിൽ കണക്റ്റ് ചെയ്യുക. Sideloadly-യിൽ `NextaChelavu.ipa` ഇട്ട് Apple ID നൽകി Start.
3. iPhone: Settings → Privacy & Security → **Developer Mode** ഓൺ. Settings → General → VPN & Device Management → Trust.
4. 7 ദിവസം കൂടുമ്പോൾ **അതേ Apple ID** വച്ച് വീണ്ടും Start. ആപ്പ് ഡിലീറ്റ് ചെയ്യരുത്: ഡിലീറ്റ് ചെയ്താൽ വിവരങ്ങൾ പോകും.

## BBK SMS ഓട്ടോമേഷൻ
Shortcuts → Automation → + → Message:
- Sender: BBK. തിരഞ്ഞെടുക്കാൻ പറ്റുന്നില്ലെങ്കിൽ പകരം Message Contains: `BHD`
- Run Immediately → Next → New Blank Automation
- ആക്ഷൻ 1: **URL Encode** ← Shortcut Input
- ആക്ഷൻ 2: **Open URLs** ← `nextachelavu://add?sms=` + URL Encoded Text

SMS വായിക്കുന്ന ഭാഗം `src/logic.ts`-ലെ `parseSms`. ടെസ്റ്റിലെ SMS-കൾ സാങ്കൽപ്പികമാണ്.

## Development
```
npm ci
npm test && npm run typecheck
npm run web      # UI preview; notifications and date pickers work only on iPhone
```
വോയ്സ് തിരിച്ചറിയാൻ iOS ശബ്ദം Apple-ന്റെ സെർവറിലേക്ക് അയച്ചേക്കാം.
