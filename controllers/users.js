let userModel = require("../schemas/users");

module.exports = {
  /**
   * Tạo người dùng mới
   */
  CreateAnUser: async function (username, password, email, fullName, avatarUrl) {
    let newItem = new userModel({
      username: username,
      password: password,
      email: email,
      fullName: fullName || "",
      avatarUrl: avatarUrl || ""
    });
    await newItem.save();
    return newItem;
  },

  /**
   * Tìm user theo ID (loại bỏ user đã xóa)
   */
  FindByID: async function (id) {
    return await userModel.findOne({
      _id: id,
      isDeleted: false
    });
  },

  /**
   * Tìm user theo username
   */
  FindByUsername: async function (username) {
    return await userModel.findOne({
      username: username,
      isDeleted: false
    });
  },

  /**
   * Lấy tất cả user (chưa bị xóa)
   */
  getAllUser: async function () {
    return await userModel.find({ isDeleted: false });
  }
};
