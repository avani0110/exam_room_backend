import express from 'express';

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === process.env.ADMIN_USER && password === process.env.ADMIN_PASS) {
    return res.json({ ok: true, token: 'dummy-token' });
  }
  return res.status(401).json({ ok: false, error: 'Invalid credentials' });
});

export default router;
