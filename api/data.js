// Lưu và đọc sơ đồ bàn tiệc dùng chung (Upstash Redis)
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return res.status(500).json({ error: "Chưa kết nối Redis" });

  const redis = async (command) => {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: JSON.stringify(command),
    });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || r.status);
    return j.result;
  };

  try {
    if (req.method === "GET") {
      const v = await redis(["GET", "xepban"]);
      return res.status(200).json({ state: v ? JSON.parse(v) : null });
    }
    if (req.method === "POST") {
      const { password, state } = req.body || {};
      const admin = process.env.ADMIN_PASSWORD;
      if (!admin || password !== admin) return res.status(401).json({ error: "Sai mật khẩu" });
      if (!state || !Array.isArray(state.t)) return res.status(400).json({ error: "Dữ liệu không hợp lệ" });
      await redis(["SET", "xepban", JSON.stringify(state)]);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).end();
  } catch (e) {
    return res.status(500).json({ error: "Lỗi máy chủ dữ liệu" });
  }
};
