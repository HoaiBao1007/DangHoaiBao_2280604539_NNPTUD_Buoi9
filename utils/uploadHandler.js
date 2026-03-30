const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Thư mục lưu file upload
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

// Tạo thư mục nếu chưa tồn tại
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Cấu hình lưu file trên disk
 * - Tên file: timestamp + tên gốc (tránh trùng lặp)
 * - Thư mục: /uploads/
 */
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    // Tạo tên unique: <timestamp>-<tên gốc>
    let uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

/**
 * Bộ lọc file (tùy chọn - chấp nhận mọi loại file)
 * Có thể giới hạn ở đây nếu cần
 */
const fileFilter = function (req, file, cb) {
  cb(null, true); // Chấp nhận tất cả file
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // Giới hạn 10MB
  }
});

module.exports = upload;
