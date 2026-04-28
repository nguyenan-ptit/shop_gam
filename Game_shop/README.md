## Kết nối Frontend (FE) với Backend (BE)

Project hiện đang chạy theo kiểu “mock” (data + login/balance lưu bằng `localStorage`).  
Nếu bạn có BE thật, FE đã được thêm sẵn lớp gọi API và có thể bật lên bằng cấu hình.

### 1) Cấu hình URL BE

Mở file `assets/js/config.js` và set:

- `API_BASE_URL`: ví dụ `http://localhost:3000`
- `ACCOUNTS_PATH`: endpoint trả về danh sách nick (mặc định: `/accounts`)

Hoặc set nhanh bằng DevTools (Console):

```js
localStorage.setItem("API_BASE_URL", "http://localhost:3000");
```

### 2) Format response tối thiểu FE hỗ trợ

Endpoint `ACCOUNTS_PATH` có thể trả về 1 trong các dạng:

- `[{...}, {...}]`
- `{ "data": [{...}] }`
- `{ "accounts": [{...}] }`

Mỗi account nên có `id` (hoặc `_id`/`code`) và các field như: `gameName`, `image`, `skin`, `champions`, `skinsCount`, `rank`, `price`, `note`, `detailImages`.

### 3) Lưu ý CORS & chạy FE qua HTTP

- Nên chạy FE bằng server (không mở trực tiếp `file://`) để tránh lỗi CORS.
- Nếu FE gọi sang BE khác port/domain, BE cần bật CORS cho origin của FE.
