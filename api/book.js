// 책 제목 검색 (Vercel 서버 기능). Vercel 환경 변수 KAKAO_REST_KEY가 없으면 꺼진 상태로 응답합니다.
module.exports = async (req, res) => {
  const key = process.env.KAKAO_REST_KEY;
  res.setHeader('Cache-Control', 'no-store');
  if (!key) return res.status(200).json({ on: false });
  const q = String((req.query && req.query.q) || '').trim().slice(0, 80);
  if (!q) return res.status(200).json({ on: true });
  try {
    const r = await fetch('https://dapi.kakao.com/v3/search/book?size=6&target=title&query=' + encodeURIComponent(q), { headers: { Authorization: 'KakaoAK ' + key } });
    if (!r.ok) return res.status(502).json({ on: true, error: 'search' });
    const d = await r.json();
    res.status(200).json({ on: true, items: (d.documents || []).map(b => ({ title: b.title, author: (b.authors || []).join(', '), publisher: b.publisher, cover: b.thumbnail })) });
  } catch (e) { res.status(502).json({ on: true, error: 'search' }); }
};
