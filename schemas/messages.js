const mongoose = require("mongoose");

/**
 * Schema Message
 * 
 * from   : Người gửi (tham chiếu đến User)
 * to     : Người nhận (tham chiếu đến User)
 * contentMessage : Nội dung tin nhắn
 *   - type    : "text" | "file"
 *   - content : Nội dung text hoặc URL file
 */
const messageSchema = new mongoose.Schema(
  {
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "Người gửi (from) là bắt buộc"]
    },

    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "Người nhận (to) là bắt buộc"]
    },

    contentMessage: {
      type: {
        type: String,
        enum: {
          values: ["text", "file"],
          message: "Loại tin nhắn phải là 'text' hoặc 'file'"
        },
        required: [true, "Loại tin nhắn (type) là bắt buộc"]
      },
      content: {
        type: String,
        required: [true, "Nội dung tin nhắn (content) là bắt buộc"]
      }
    }
  },
  {
    timestamps: true  // Tự động thêm createdAt và updatedAt
  }
);

// Index để tăng tốc truy vấn lịch sử hội thoại
messageSchema.index({ from: 1, to: 1, createdAt: -1 });

module.exports = mongoose.model("message", messageSchema);
