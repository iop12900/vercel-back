import "dotenv/config";
import app from "./app.js";

const isVercel = !!process.env.VERCEL;

if (!isVercel) {
  const port = process.env.PORT || 4000;
  app.listen(port, () => {
    console.log(`[server] listening on port ${port}`);
  });
}

export default app;
