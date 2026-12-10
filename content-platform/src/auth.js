// ============================================================
// content-platform/src/auth.js — 註冊/登入（零新依賴）
//
// - 密碼用 Node 內建 crypto.scryptSync 加鹽雜湊
// - 登入用 HMAC 簽名 token（httpOnly cookie），唔使裝 JWT/session 套件
// ============================================================
'use strict';

const crypto = require('crypto');
const config = require('./config');

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 日

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  try {
    const [salt, hash] = String(stored || '').split(':');
    if (!salt || !hash) return false;
    const h = crypto.scryptSync(String(password), salt, 64);
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(h));
  } catch (e) {
    return false;
  }
}

function issueToken(userId) {
  const exp = Date.now() + TOKEN_TTL_MS;
  const payload = `${userId}.${exp}`;
  const sig = crypto.createHmac('sha256', config.sessionSecret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  if (!userId || !exp || !sig || Number.isNaN(Number(userId))) return null;
  if (Date.now() > Number(exp)) return null;
  const expect = crypto.createHmac('sha256', config.sessionSecret).update(`${userId}.${exp}`).digest('hex');
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return Number(userId);
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    try {
      out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    } catch (e) {
      out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    }
  }
  return out;
}

function currentUserId(req) {
  const cookie = parseCookies(req)[config.cookieName];
  return verifyToken(cookie || req.header('x-session-token') || '');
}

function setSessionCookie(res, token) {
  res.cookie(config.cookieName, token, { httpOnly: true, sameSite: 'lax', maxAge: TOKEN_TTL_MS, path: '/' });
}

function clearSessionCookie(res) {
  res.clearCookie(config.cookieName, { path: '/' });
}

// 多租戶中間件：登入 + 解析目前 workspace
function requireAuth(models) {
  return async (req, res, next) => {
    const uid = currentUserId(req);
    const notAuthed = (json) => {
      if (json || req.path.indexOf('/api/') === 0) {
        return res.status(401).json({ error: '未登入' });
      }
      return res.redirect('/login');
    };

    if (!uid) return notAuthed(false);
    const user = await models.User.findByPk(uid);
    if (!user) {
      clearSessionCookie(res);
      return notAuthed(false);
    }

    const memberships = await models.Membership.findAll({ where: { user_id: uid } });
    const workspaceIds = memberships.map((m) => m.workspace_id);

    let workspaces = [];
    if (workspaceIds.length) {
      workspaces = await models.Workspace.findAll({ where: { id: workspaceIds }, order: [['id', 'ASC']] });
    }

    const cookieWs = Number(parseCookies(req)['cp_ws'] || 0);
    const requested = Number(req.query.ws || req.header('x-workspace-id') || cookieWs || 0);
    const allowed = new Set(workspaces.map((w) => w.id));
    const workspace = (requested && allowed.has(requested) && workspaces.find((w) => w.id === requested)) || workspaces[0] || null;

    req.user = user;
    req.workspaces = workspaces;
    req.workspace = workspace;
    next();
  };
}

module.exports = {
  hashPassword, verifyPassword, issueToken, verifyToken,
  currentUserId, setSessionCookie, clearSessionCookie, requireAuth, parseCookies, TOKEN_TTL_MS
};