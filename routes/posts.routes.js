import { Router } from "express";
import { createPost, deletePost, getPost, listPosts, updatePost } from "../controllers/posts.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", listPosts);
router.get("/:id", getPost);
router.post("/", requireAuth, createPost);
router.put("/:id", requireAuth, updatePost);
router.delete("/:id", requireAuth, deletePost);

export default router;
