# Run Local (FE <-> BE)

## Backend (Spring Boot)

1. Start MySQL and make sure database `shop_game` exists.
2. Run backend:

```powershell
cd "C:\Users\ThinkPad\Desktop\Shop_Game\Shop 3"
.\gradlew.bat bootRun
```

Backend default port is `8081` (see `Shop 3/src/main/resources/application.properties`).

Quick API checks:

- `GET http://localhost:8081/products`
- `GET http://localhost:8081/categories`
- `POST http://localhost:8081/auth/login` with JSON `{ "username": "...", "password": "..." }`

## Frontend (Static HTML)

Run the FE via an HTTP server (recommended: VSCode Live Server), then open `index.html`.

FE reads backend base URL from:

- `window.__APP_CONFIG__.API_BASE_URL` in `assets/js/config.js` (default: `http://localhost:8081`)
- or `localStorage.API_BASE_URL` (overrides config)

To override quickly:

```js
localStorage.setItem("API_BASE_URL", "http://localhost:8081");
```

## CORS

Backend CORS is configured in `Shop 3/src/main/java/vn/game/shop/Config/CorsConfig.java` to allow local dev
origins like `http://localhost:*` and `http://127.0.0.1:*`.

