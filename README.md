# Disaster Alert and Response (DAR)

This repository contains a Django backend and an Expo (React Native) frontend for the Disaster Alert and Response system.

Project structure
- `DAR_FrontEnd/` — Expo React Native app (frontend)
- `disaster_system/` — Django backend and app

Prerequisites
- Python 3.8+ (check with `python --version` or `python3 --version`)
- Node.js and npm (check with `node --version` and `npm --version`)
- Git (optional)

**Backend setup**

1. Create and activate a virtual environment (recommended)

Windows (PowerShell)

```
cd disaster_system
python -m venv venv
venv\\Scripts\\Activate.ps1
```

Windows (Command Prompt)

```
cd disaster_system
python -m venv venv
venv\\Scripts\\activate
```

macOS / Linux

```
cd disaster_system
python3 -m venv venv
source venv/bin/activate
```

2. Install Python dependencies

```
pip install django djangorestframework
# optional: pip install django-cors-headers
```

(Use `pip3` if your system maps `python` to Python 2.x.)

3. (Optional) Create a new project / app

```
django-admin startproject Project_Name
python manage.py startapp django_appname
```

4. Database migrations and admin user

```
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

5. Freeze dependencies to `requirements.txt`

```
pip freeze > requirements.txt
```

6. Run the development server

```
python manage.py runserver
```

**Frontend setup (Expo / React Native)**

1. Create a new Expo app (example name)

```
npx create-expo-app Name_FrontendProject --template blank
```

2. Install frontend dependencies

```
npx expo install react-dom react-native-web
npm install @react-navigation/native
npm install react-native-screens react-native-safe-area-context
npm install @react-navigation/native-stack
npm install axios
```

3. Install node modules and start Expo

```
cd DAR_FrontEnd
npm install
npm start
# or: npm run android  (Android)
#      npm run ios      (macOS only)
```

Notes
- The backend in this repository uses SQLite by default (`db.sqlite3`).
- After creating or updating the backend dependencies, run `pip freeze > requirements.txt` to capture them.