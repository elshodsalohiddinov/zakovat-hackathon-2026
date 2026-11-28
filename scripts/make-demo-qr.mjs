// NAMUNA QR rasmini yaratadi (sintetik, haqiqiy saytga olib bormaydi: 192.0.2.0/24 hujjat uchun ajratilgan IP oralig'i).
import QRCode from "qrcode";
await QRCode.toFile("public/demo/namuna-qr.png", "http://192.0.2.10/tolov?namuna=1", { width: 360, margin: 2 });
console.log("public/demo/namuna-qr.png yaratildi");
