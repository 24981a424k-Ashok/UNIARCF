# UNI ARC Native Frontend

The frontend has been converted from FastAPI/Jinja templates into an Expo React Native app. The app now runs from `App.js` and the `src/` folder, calls the hosted backend directly, and uses native screens instead of browser templates.

## Run

```bash
npm install
npm start
```

Expo will show options for Android, iOS, and web. To point at another backend:

```bash
EXPO_PUBLIC_API_BASE_URL=https://your-backend.example.com npm start
```

On Windows PowerShell:

```powershell
$env:EXPO_PUBLIC_API_BASE_URL="https://your-backend.example.com"
npm start
```

## Native App Structure

```text
App.js                    # Root app and native tab navigation
src/api.js                # Backend API client
src/firebase.js           # Firebase email/custom-token auth bridge
src/config.js             # Languages, countries, interests, fallback images
src/components/           # Shared native UI components
src/screens/              # Dashboard, login, saved, history, mock test, universe, students, agent, intel, forecast
static/                   # Reused image assets
server.py                 # Optional local API proxy only
```

## Converted Screens

- Login with Firebase email auth and Twilio OTP backend auth
- Main dashboard with category, country, language filters, breaking news, top stories, briefs, trending reports, newspapers, save, track, update
- Student intelligence with profile/category/country/language filters and portal shortcuts
- Personal AI agent with interest selection, personalized feed, article chat, tracking, verification request
- Universe country node with translation support
- Saved articles and reading history
- Mock test generator with scoring and explanations
- Senior analyst report and geopolitical forecast

The old `templates/` and browser scripts are no longer part of the runtime path. They can be kept as reference while the native app is validated against the live backend.
