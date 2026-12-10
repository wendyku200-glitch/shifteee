// content-platform/src/db.js — 獨立資料庫連線（同 ShiftE+ 分開）
'use strict';

const { Sequelize } = require('sequelize');
const config = require('./config');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: config.dbPath,
  logging: false
});

module.exports = { sequelize };