var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
let mongoose = require('mongoose');

var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
// Phục vụ file upload tĩnh
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Kết nối MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/NNPTUD-S2');

mongoose.connection.on('connected', function () {
  console.log("Đã kết nối MongoDB thành công!");
});

mongoose.connection.on('error', function (err) {
  console.log("Lỗi kết nối MongoDB: " + err);
});

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/messages', require('./routes/messages'));

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  res.status(err.status || 500);
  res.send({
    message: err.message
  });
});

module.exports = app;
