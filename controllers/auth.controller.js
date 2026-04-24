import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";

const TOKEN_TTL = "7d";

function sign(user) {
  return jwt.sign({ id: user.id, username: user.username, email: user.email }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL });
}

export async function register(req, res) {
  const { email, username, password } = req.body || {};

  if (!email || !username || !password) {
    return res.status(400).json({ error: "이메일, 사용자명, 비밀번호는 필수입니다." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "비밀번호는 6자 이상이어야 합니다." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, username, passwordHash },
      select: { id: true, email: true, username: true, createdAt: true },
    });
    return res.status(201).json({ token: sign(user), user });
  } catch (err) {
    // P2002 = Prisma unique constraint violation
    if (err.code === "P2002") {
      return res.status(409).json({ error: "이미 등록된 이메일 또는 사용자명입니다." });
    }
    console.error("register error:", err);
    return res.status(500).json({ error: "회원가입 중 오류가 발생했습니다." });
  }
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "이메일과 비밀번호를 입력하세요." });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: "이메일 또는 비밀번호가 올바르지 않습니다." });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "이메일 또는 비밀번호가 올바르지 않습니다." });
    }

    const publicUser = { id: user.id, email: user.email, username: user.username };
    return res.json({ token: sign(publicUser), user: publicUser });
  } catch (err) {
    console.error("login error:", err);
    return res.status(500).json({ error: "로그인 중 오류가 발생했습니다." });
  }
}

export async function me(req, res) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, username: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
    return res.json({ user });
  } catch (err) {
    console.error("me error:", err);
    return res.status(500).json({ error: "사용자 조회 실패" });
  }
}
