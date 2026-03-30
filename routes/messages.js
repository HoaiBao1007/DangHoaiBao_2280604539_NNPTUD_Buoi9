var express = require('express');
var router = express.Router();
let { checkLogin } = require('../utils/authHandler');
let upload = require('../utils/uploadHandler');
let messageController = require('../controllers/messages');
let userController = require('../controllers/users');

/**
 * =====================================================================
 * GET /messages/:userID
 * Lấy toàn bộ tin nhắn trong hội thoại giữa user hiện tại và userID
 * Bao gồm:
 *   - from: currentUser, to: userID   (user hiện tại gửi đến userID)
 *   - from: userID,      to: currentUser (userID gửi đến user hiện tại)
 * 
 * Yêu cầu: Đăng nhập (JWT)
 * =====================================================================
 */
router.get('/:userID', checkLogin, async function (req, res, next) {
  try {
    let currentUserId = req.userId;
    let targetUserId = req.params.userID;

    // Kiểm tra user đích có tồn tại không
    let targetUser = await userController.FindByID(targetUserId);
    if (!targetUser) {
      return res.status(404).send({
        message: "Người dùng không tồn tại"
      });
    }

    // Lấy toàn bộ hội thoại
    let messages = await messageController.getConversation(currentUserId, targetUserId);

    res.send({
      message: "Lấy hội thoại thành công",
      partner: {
        _id: targetUser._id,
        username: targetUser.username,
        fullName: targetUser.fullName,
        avatarUrl: targetUser.avatarUrl
      },
      total: messages.length,
      data: messages
    });
  } catch (err) {
    res.status(500).send({ message: err.message });
  }
});

/**
 * =====================================================================
 * POST /messages
 * Gửi tin nhắn đến một user khác
 * 
 * Body (multipart/form-data nếu có file, application/json nếu text):
 *   - to      : ID người nhận (bắt buộc)
 *   - content : Nội dung text (bắt buộc nếu không có file)
 *   - file    : File đính kèm (optional, field name: "file")
 * 
 * Logic:
 *   - Nếu request có file đính kèm → type = "file", content = URL file
 *   - Nếu không có file              → type = "text", content = req.body.content
 * 
 * Yêu cầu: Đăng nhập (JWT)
 * =====================================================================
 */
router.post('/', checkLogin, upload.single('file'), async function (req, res, next) {
  try {
    let currentUserId = req.userId;
    let { to, content } = req.body;

    // Kiểm tra người nhận
    if (!to) {
      return res.status(400).send({
        message: "Vui lòng cung cấp ID người nhận (to)"
      });
    }

    // Không cho tự nhắn cho bản thân
    if (to === currentUserId.toString()) {
      return res.status(400).send({
        message: "Bạn không thể gửi tin nhắn cho chính mình"
      });
    }

    // Kiểm tra user nhận có tồn tại không
    let targetUser = await userController.FindByID(to);
    if (!targetUser) {
      return res.status(404).send({
        message: "Người nhận không tồn tại"
      });
    }

    let messageType;
    let messageContent;

    // Xác định loại tin nhắn dựa vào việc có file hay không
    if (req.file) {
      // Có file đính kèm → type = "file"
      messageType = "file";
      // Tạo URL trỏ đến file đã upload
      // req.protocol: http/https, req.get('host'): localhost:3000
      let fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
      messageContent = fileUrl;
    } else {
      // Không có file → type = "text"
      if (!content || content.trim() === '') {
        return res.status(400).send({
          message: "Vui lòng cung cấp nội dung tin nhắn (content) hoặc đính kèm file"
        });
      }
      messageType = "text";
      messageContent = content.trim();
    }

    // Lưu tin nhắn vào database
    let newMessage = await messageController.sendMessage(
      currentUserId,
      to,
      messageType,
      messageContent
    );

    res.status(201).send({
      message: "Gửi tin nhắn thành công",
      data: newMessage
    });
  } catch (err) {
    res.status(500).send({ message: err.message });
  }
});

/**
 * =====================================================================
 * GET /messages
 * Lấy tin nhắn cuối cùng của mỗi cuộc hội thoại mà user hiện tại tham gia.
 * Trả về danh sách các hội thoại, mỗi phần tử gồm:
 *   - partner      : Thông tin user đối diện
 *   - lastMessage  : Tin nhắn mới nhất của hội thoại
 * 
 * Sắp xếp theo thời gian tin nhắn cuối cùng (mới nhất lên đầu)
 * 
 * Yêu cầu: Đăng nhập (JWT)
 * =====================================================================
 */
router.get('/', checkLogin, async function (req, res, next) {
  try {
    let currentUserId = req.userId;

    let conversations = await messageController.getLastMessages(currentUserId);

    res.send({
      message: "Lấy danh sách hội thoại thành công",
      total: conversations.length,
      data: conversations
    });
  } catch (err) {
    res.status(500).send({ message: err.message });
  }
});

module.exports = router;
