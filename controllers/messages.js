let messageModel = require("../schemas/messages");
let mongoose = require("mongoose");

module.exports = {
  /**
   * Lấy toàn bộ tin nhắn giữa currentUser và targetUser
   * (bao gồm cả chiều gửi và chiều nhận)
   * 
   * @param {string} currentUserId - ID của user đang đăng nhập
   * @param {string} targetUserId  - ID của user muốn xem hội thoại
   */
  getConversation: async function (currentUserId, targetUserId) {
    return await messageModel
      .find({
        $or: [
          // currentUser gửi đến targetUser
          { from: currentUserId, to: targetUserId },
          // targetUser gửi đến currentUser
          { from: targetUserId, to: currentUserId }
        ]
      })
      .populate("from", "username fullName avatarUrl")
      .populate("to", "username fullName avatarUrl")
      .sort({ createdAt: 1 }); // Sắp xếp theo thời gian tăng dần
  },

  /**
   * Gửi tin nhắn mới
   * 
   * @param {string} fromId  - ID người gửi (user hiện tại)
   * @param {string} toId    - ID người nhận
   * @param {string} type    - Loại tin nhắn: "text" | "file"
   * @param {string} content - Nội dung text hoặc URL file
   */
  sendMessage: async function (fromId, toId, type, content) {
    let newMessage = new messageModel({
      from: fromId,
      to: toId,
      contentMessage: {
        type: type,
        content: content
      }
    });
    await newMessage.save();

    // Populate để trả về thông tin đầy đủ
    return await messageModel
      .findById(newMessage._id)
      .populate("from", "username fullName avatarUrl")
      .populate("to", "username fullName avatarUrl");
  },

  /**
   * Lấy tin nhắn cuối cùng của mỗi cuộc hội thoại mà user hiện tại có tham gia.
   * Trả về danh sách các hội thoại (mỗi user khác 1 hội thoại) 
   * kèm tin nhắn mới nhất.
   * 
   * @param {string} currentUserId - ID của user đang đăng nhập
   */
  getLastMessages: async function (currentUserId) {
    let currentId = new mongoose.Types.ObjectId(currentUserId);

    /*
     * Pipeline:
     * 1. Lọc tất cả message mà currentUser là from hoặc to
     * 2. Tạo field "partner" = người còn lại trong hội thoại
     * 3. Group theo partner, lấy message mới nhất (sort createdAt desc, first)
     * 4. Populate thông tin partner và message
     */
    let results = await messageModel.aggregate([
      {
        // Bước 1: Lọc các message liên quan đến currentUser
        $match: {
          $or: [
            { from: currentId },
            { to: currentId }
          ]
        }
      },
      {
        // Bước 2: Tạo field "partner" = ID của người còn lại
        $addFields: {
          partner: {
            $cond: {
              if: { $eq: ["$from", currentId] },
              then: "$to",
              else: "$from"
            }
          }
        }
      },
      {
        // Bước 3: Sắp xếp theo thời gian mới nhất trước
        $sort: { createdAt: -1 }
      },
      {
        // Bước 4: Group theo partner, lấy message đầu tiên (mới nhất)
        $group: {
          _id: "$partner",
          lastMessage: { $first: "$$ROOT" }
        }
      },
      {
        // Bước 5: Sắp xếp lại theo thời gian của lastMessage (mới nhất lên đầu)
        $sort: { "lastMessage.createdAt": -1 }
      },
      {
        // Bước 6: Lookup thông tin partner từ collection users
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "partnerInfo"
        }
      },
      {
        $unwind: "$partnerInfo"
      },
      {
        // Bước 7: Lookup thông tin người gửi (from) trong lastMessage
        $lookup: {
          from: "users",
          localField: "lastMessage.from",
          foreignField: "_id",
          as: "lastMessage.fromInfo"
        }
      },
      {
        $unwind: "$lastMessage.fromInfo"
      },
      {
        // Bước 8: Lookup thông tin người nhận (to) trong lastMessage
        $lookup: {
          from: "users",
          localField: "lastMessage.to",
          foreignField: "_id",
          as: "lastMessage.toInfo"
        }
      },
      {
        $unwind: "$lastMessage.toInfo"
      },
      {
        // Bước 9: Chỉ lấy các field cần thiết
        $project: {
          _id: 0,
          partner: {
            _id: "$partnerInfo._id",
            username: "$partnerInfo.username",
            fullName: "$partnerInfo.fullName",
            avatarUrl: "$partnerInfo.avatarUrl"
          },
          lastMessage: {
            _id: "$lastMessage._id",
            from: {
              _id: "$lastMessage.fromInfo._id",
              username: "$lastMessage.fromInfo.username",
              fullName: "$lastMessage.fromInfo.fullName"
            },
            to: {
              _id: "$lastMessage.toInfo._id",
              username: "$lastMessage.toInfo.username",
              fullName: "$lastMessage.toInfo.fullName"
            },
            contentMessage: "$lastMessage.contentMessage",
            createdAt: "$lastMessage.createdAt"
          }
        }
      }
    ]);

    return results;
  }
};
