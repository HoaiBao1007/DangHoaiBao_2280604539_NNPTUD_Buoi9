let jwt = require('jsonwebtoken');
let userController = require("../controllers/users");

const JWT_SECRET = 'HUTECH';

module.exports = {
  /**
   * Middleware kiểm tra đăng nhập qua JWT.
   * Token có thể nằm trong cookie hoặc Authorization header (Bearer <token>).
   * 
   * Nếu hợp lệ: gắn req.userId và gọi next()
   * Nếu không hợp lệ: trả về 401
   */
  checkLogin: function (req, res, next) {
    try {
      let token;

      // Ưu tiên lấy từ cookie
      if (req.cookies && req.cookies.token) {
        token = req.cookies.token;
      } else {
        // Lấy từ Authorization header
        let authHeader = req.headers.authorization;
        if (!authHeader) {
          return res.status(401).send({
            message: "Vui lòng đăng nhập. Không tìm thấy token xác thực."
          });
        }
        if (!authHeader.startsWith("Bearer ")) {
          return res.status(401).send({
            message: "Định dạng token không hợp lệ. Sử dụng: Bearer <token>"
          });
        }
        token = authHeader.split(' ')[1];
      }

      // Xác thực token
      let decoded = jwt.verify(token, JWT_SECRET);
      req.userId = decoded.id;
      next();
    } catch (error) {
      return res.status(401).send({
        message: "Token không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại."
      });
    }
  }
};
