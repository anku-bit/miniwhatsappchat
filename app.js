const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const session = require("express-session");
const Chat = require("./models/chat");
const User = require("./models/user");

const app = express();

// View engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
app.use(
  session({ secret: "mysecretkey", resave: false, saveUninitialized: false })
);

// MongoDB connection
mongoose
  .connect("mongodb://127.0.0.1:27017/whatsapp")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.log(err));

// Authentication middleware
function requireLogin(req, res, next) {
  if (!req.session.userId) return res.redirect("/login");
  next();
}

// ---------------- ROUTES ----------------

// Redirect root
app.get("/", (req, res) => res.redirect("/chats"));

// ---------------- SIGNUP ----------------
app.get("/signup", (req, res) => res.render("signup"));
app.post("/signup", async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = new User({ username, password });
    await user.save();
    req.session.userId = user._id;
    res.redirect("/chats");
  } catch (err) {
    console.log(err);
    res.send("❌ Username might already exist");
  }
});

// ---------------- LOGIN ----------------
app.get("/login", (req, res) => res.render("login"));
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user) return res.send("❌ No such user found!");
  const valid = await user.comparePassword(password);
  if (valid) {
    req.session.userId = user._id;
    res.redirect("/chats");
  } else {
    res.send("❌ Incorrect password!");
  }
});

// ---------------- LOGOUT ----------------
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

// ---------------- SHOW CHATS ----------------
app.get("/chats", requireLogin, async (req, res) => {
  const searchQuery = req.query.search || "";
  let chats = searchQuery
    ? await Chat.find({ from: { $regex: searchQuery, $options: "i" } })
    : await Chat.find();

  const user = await User.findById(req.session.userId);

  if (!user) {
    return res.redirect("/login");
  }

  res.render("index.ejs", {
    chats,
    searchQuery,
    username: user.username, // ⚡ pass username safely
  });
});

// ---------------- CREATE CHAT ----------------
app.get("/chats/new", requireLogin, (req, res) => res.render("new.ejs"));
app.post("/chats", requireLogin, async (req, res) => {
  const { to, msg } = req.body;
  const user = await User.findById(req.session.userId);
  await Chat.create({ from: user.username, to, msg });
  res.redirect("/chats");
});

// ---------------- EDIT CHAT ----------------
app.get("/chats/:id/edit", requireLogin, async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  res.render("edit.ejs", { chat });
});

// ---------------- UPDATE CHAT ----------------
app.put("/chats/:id", requireLogin, async (req, res) => {
  await Chat.findByIdAndUpdate(req.params.id, { msg: req.body.msg });
  res.redirect("/chats");
});

// ---------------- DELETE CHAT ----------------
app.delete("/chats/:id", requireLogin, async (req, res) => {
  await Chat.findByIdAndDelete(req.params.id);
  res.redirect("/chats");
});

// ---------------- START SERVER ----------------
app.listen(8080, () =>
  console.log("🚀 Server running at http://localhost:8080")
);
