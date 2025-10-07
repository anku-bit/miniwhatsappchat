const mongoose = require("mongoose");
const Chat = require("./models/chat");

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/whatsapp");
  console.log("✅ MongoDB connected");

  const chats = [
    { from: "ankush", to: "abhi", msg: "hello" },
    { from: "abhi", to: "ankush", msg: "hi" },
    { from: "anku", to: "abhi", msg: "hii" },
  ];

  await Chat.insertMany(chats);
  console.log("✅ Chats inserted successfully");
  process.exit();
}

main();
