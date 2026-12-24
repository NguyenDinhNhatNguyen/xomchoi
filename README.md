# Chơi chung

Game chơi chung trên điện thoại cho bạn bè và gia đình. Có 9 nhóm trò, từ Ma sói, bài lá, cờ đến trò đoán chữ.

## Thử trên một máy

Chạy máy chủ tĩnh trong thư mục này:

```
python -m http.server 8766 --bind 127.0.0.1
```

Mở `http://localhost:8766/?local` trong nhiều tab. Mỗi tab là một người chơi. Chế độ này không cần mạng, trừ mã QR.

Chạy test luật chơi:

```
npm test
```

## Đưa lên mạng (miễn phí)

Xem `docs/deploy.md`.

Chạy test luật Firebase: `npm run test:rules` (cần Java 25 và firebase-tools).
