// ============================================================
// content-platform/src/models.js — 多租戶資料模型
//
// 租戶隔離：Post / BrandProfile / Membership 都以 workspace_id 分隔，
// 每個使用者登入後只係睇到自己所屬 workspace 嘅嘢。
// ============================================================
'use strict';

const { DataTypes } = require('sequelize');

function defineModels(sequelize) {
  // 工作空間（tenant）
  const Workspace = sequelize.define('Workspace', {
    name: { type: DataTypes.STRING, allowNull: false, defaultValue: '我的工作空間' },
    slug: { type: DataTypes.STRING, unique: true },
    plan: { type: DataTypes.STRING, defaultValue: 'free' },   // free | pro | agency
    status: { type: DataTypes.STRING, defaultValue: 'active' },
    quota_limit: { type: DataTypes.INTEGER, defaultValue: 10 },
    quota_used: { type: DataTypes.INTEGER, defaultValue: 0 },
    quota_month: { type: DataTypes.STRING },          // 'YYYY-MM' 用嚟每月重設配額
    // IG 連線（每 workspace 各自嘅 token，方便日後做 Meta OAuth）
    ig_access_token: { type: DataTypes.TEXT },
    ig_user_id: { type: DataTypes.STRING },
    ig_graph_version: { type: DataTypes.STRING, defaultValue: 'v21.0' }
  }, { timestamps: true });

  // 使用者
  const User = sequelize.define('User', {
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    name: { type: DataTypes.STRING },
    password_hash: { type: DataTypes.STRING, allowNull: false }
  }, { timestamps: true });

  // 成員關係（一個 user 可屬多個 workspace）
  const Membership = sequelize.define('Membership', {
    role: { type: DataTypes.STRING, defaultValue: 'owner' }   // owner | member
  }, { timestamps: true });

  // 品牌檔案（1 workspace : 1 brand）
  const BrandProfile = sequelize.define('BrandProfile', {
    name: { type: DataTypes.STRING, defaultValue: '我的品牌' },
    brand_name: { type: DataTypes.STRING },
    tagline: { type: DataTypes.STRING },
    logo_text: { type: DataTypes.STRING, defaultValue: 'B' },
    primary_color: { type: DataTypes.STRING, defaultValue: '#128c7e' },
    secondary_color: { type: DataTypes.STRING, defaultValue: '#0d6b5f' },
    accent_color: { type: DataTypes.STRING, defaultValue: '#ffe082' },
    text_color: { type: DataTypes.STRING, defaultValue: '#ffffff' },
    website_url: { type: DataTypes.STRING },
    handle_ig: { type: DataTypes.STRING },
    handle_xhs: { type: DataTypes.STRING },
    tone: { type: DataTypes.STRING, defaultValue: '親切、直接、實用' },
    product_description: { type: DataTypes.TEXT },
    target_audience: { type: DataTypes.STRING },
    default_hashtags: { type: DataTypes.TEXT }
  }, { timestamps: true });

  // Hook 庫（workspace_id = null 代表全域模板；有值 = 客戶自訂）
  const HookBank = sequelize.define('HookBank', {
    workspace_id: { type: DataTypes.INTEGER, allowNull: true },
    platform: { type: DataTypes.STRING, defaultValue: 'both' },
    category: { type: DataTypes.STRING },
    formula: { type: DataTypes.STRING },
    template: { type: DataTypes.TEXT },
    example: { type: DataTypes.TEXT },
    engagement_hint: { type: DataTypes.STRING },
    is_custom: { type: DataTypes.BOOLEAN, defaultValue: false }
  }, { timestamps: true });

  // 貼文
  const Post = sequelize.define('Post', {
    status: { type: DataTypes.STRING, defaultValue: 'draft' }, // draft | approved | publishing | published | failed | rejected | ready
    platform: { type: DataTypes.STRING, defaultValue: 'both' }, // instagram | xiaohongshu | both
    topic: { type: DataTypes.STRING },
    hook_id: { type: DataTypes.INTEGER, allowNull: true },
    title: { type: DataTypes.TEXT },
    body: { type: DataTypes.TEXT },
    hashtags: { type: DataTypes.TEXT },
    cta: { type: DataTypes.STRING },
    image_paths: { type: DataTypes.TEXT, defaultValue: '[]' },
    scheduled_at: { type: DataTypes.DATE, allowNull: true },
    published_at: { type: DataTypes.DATE, allowNull: true },
    platform_post_id: { type: DataTypes.STRING },
    error_message: { type: DataTypes.TEXT },
    raw_data: { type: DataTypes.TEXT }
  }, { timestamps: true });

  // —— 關聯 ——
  Workspace.hasOne(BrandProfile, { foreignKey: 'workspace_id', as: 'brand' });
  BrandProfile.belongsTo(Workspace, { foreignKey: 'workspace_id' });

  Workspace.hasMany(Post, { foreignKey: 'workspace_id' });
  Post.belongsTo(Workspace, { foreignKey: 'workspace_id' });

  User.belongsToMany(Workspace, { through: Membership, foreignKey: 'user_id' });
  Workspace.belongsToMany(User, { through: Membership, foreignKey: 'workspace_id' });

  Post.belongsTo(HookBank, { as: 'hook', foreignKey: 'hook_id', constraints: false });

  return { Workspace, User, Membership, BrandProfile, HookBank, Post };
}

module.exports = { defineModels };