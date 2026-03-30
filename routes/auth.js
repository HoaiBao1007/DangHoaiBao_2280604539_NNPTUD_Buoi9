var express = require('express');
var router = express.Router();
let userController = require('../controllers/users');
let bcrypt = require('bcrypt');
let jwt = require('jsonwebtoken');
let { checkLogin } = require('../utils/authHandler');

const JWT_SECRET = 'HUTECH';

/**
 * POST /auth/register
 * Đăng ký tài khoản mới
 * Body: { username, password, email, fullName? }
 */
router.post('/register', async function (req, res, next) {
  try {
    let { username, password, email, fullName } = req.body;

    if (!username || !password || !email) {
      return res.status(400).send({
        message: "Vui lòng cung cấp username, password và email"
      });
    }

    let newUser = await userController.CreateAnUser(
      username,
      password,
      email,
      fullName || ""
    );

    // Không trả về password
    res.status(201).send({
      message: "Đăng ký thành công",
      user: {
        _id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        fullName: newUser.fullName,
        avatarUrl: newUser.avatarUrl
      }
    });
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

/**
 * POST /auth/login
 * Đăng nhập và nhận JWT token
 * Body: { username, password }
 */
router.post('/login', async function (req, res, next) {
  try {
    let { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).send({
        message: "Vui lòng cung cấp username và password"
      });
    }

    let getUser = await userController.FindByUsername(username);
    if (!getUser) {
      return res.status(404).send({
        message: "Username không tồn tại hoặc thông tin đăng nhập sai"
      });
    }

    let isMatch = bcrypt.compareSync(password, getUser.password);
    if (!isMatch) {
      return res.status(401).send({
        message: "Username không tồn tại hoặc thông tin đăng nhập sai"
      });
    }

    // Tạo JWT
    let token = jwt.sign(
      { id: getUser._id },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Lưu vào cookie và trả về
    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 60 * 60 * 1000
    });

    res.send({
      message: "Đăng nhập thành công",
      token: token,
      user: {
        _id: getUser._id,
        username: getUser.username,
        email: getUser.email,
        fullName: getUser.fullName,
        avatarUrl: getUser.avatarUrl
      }
    });
  } catch (err) {
    res.status(500).send({ message: err.message });
  }
});

/**
 * GET /auth/me
 * Lấy thông tin user đang đăng nhập
 */
router.get('/me', checkLogin, async function (req, res, next) {
  try {
    let user = await userController.FindByID(req.userId);
    if (!user) {
      return res.status(404).send({ message: "User không tìm thấy" });
    }
    res.send({
      _id: user._id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl
    });
  } catch (err) {
    res.status(500).send({ message: err.message });
  }
});

/**
 * POST /auth/logout
 * Đăng xuất (xóa cookie token)
 */
router.post('/logout', checkLogin, function (req, res, next) {
  res.cookie('token', null, {
    maxAge: 0,
    httpOnly: true
  });
  res.send({ message: "Đăng xuất thành công" });
});

module.exports = router;
