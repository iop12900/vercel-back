import { prisma } from "../db.js";

function formatPost(post) {
  const { user, ...rest } = post;
  return {
    ...rest,
    author_id: user.id,
    author_username: user.username,
  };
}

const postWithAuthor = {
  include: { user: { select: { id: true, username: true } } },
};

export async function listPosts(req, res) {
  try {
    const posts = await prisma.post.findMany({
      ...postWithAuthor,
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ posts: posts.map(formatPost) });
  } catch (err) {
    console.error("list posts error:", err);
    res.status(500).json({ error: "목록 조회 실패" });
  }
}

export async function getPost(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "잘못된 ID" });

  try {
    const post = await prisma.post.findUnique({
      where: { id },
      ...postWithAuthor,
    });
    if (!post) return res.status(404).json({ error: "게시글을 찾을 수 없습니다." });
    res.json({ post: formatPost(post) });
  } catch (err) {
    console.error("get post error:", err);
    res.status(500).json({ error: "상세 조회 실패" });
  }
}

export async function createPost(req, res) {
  const { title, content } = req.body || {};
  if (!title || !content) {
    return res.status(400).json({ error: "제목과 내용을 모두 입력하세요." });
  }
  if (title.length > 200) {
    return res.status(400).json({ error: "제목은 200자 이내여야 합니다." });
  }

  try {
    const post = await prisma.post.create({
      data: { title, content, userId: req.user.id },
      ...postWithAuthor,
    });
    res.status(201).json({ post: formatPost(post) });
  } catch (err) {
    console.error("create post error:", err);
    res.status(500).json({ error: "작성 실패" });
  }
}

export async function updatePost(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "잘못된 ID" });

  const { title, content } = req.body || {};
  if (!title || !content) {
    return res.status(400).json({ error: "제목과 내용을 모두 입력하세요." });
  }

  try {
    const existing = await prisma.post.findUnique({ where: { id }, select: { userId: true } });
    if (!existing) return res.status(404).json({ error: "게시글을 찾을 수 없습니다." });
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ error: "본인 글만 수정할 수 있습니다." });
    }

    const post = await prisma.post.update({
      where: { id },
      data: { title, content },
      ...postWithAuthor,
    });
    res.json({ post: formatPost(post) });
  } catch (err) {
    console.error("update post error:", err);
    res.status(500).json({ error: "수정 실패" });
  }
}

export async function deletePost(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "잘못된 ID" });

  try {
    const existing = await prisma.post.findUnique({ where: { id }, select: { userId: true } });
    if (!existing) return res.status(404).json({ error: "게시글을 찾을 수 없습니다." });
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ error: "본인 글만 삭제할 수 있습니다." });
    }

    await prisma.post.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    console.error("delete post error:", err);
    res.status(500).json({ error: "삭제 실패" });
  }
}
