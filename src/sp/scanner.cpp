// SENTINEL PRIVATE — trading_intelligence C++ scanner engine (Summy's core). Own engine: shares nothing with Prime.
// stdin:  "S <symbol> <tf> <n>" then n lines "t o h l c v" (closed candles, oldest first)
// stdout: one JSON line per series. Build: g++ -O2 -std=c++17 -o scanner scanner.cpp
#include <cstdio>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <iostream>
struct Bar { double t, o, h, l, c, v; };
static std::vector<double> ema(const std::vector<double>& x, int n) { std::vector<double> o(x.size(), 0.0); if (x.empty()) return o; double k = 2.0 / (n + 1); o[0] = x[0]; for (size_t i = 1; i < x.size(); i++) o[i] = x[i] * k + o[i - 1] * (1 - k); return o; }
static std::vector<double> rsiW(const std::vector<double>& c, int n) { std::vector<double> o(c.size(), 50.0); double g = 0, l = 0;
  for (size_t i = 1; i < c.size(); i++) { double d = c[i] - c[i - 1], u = d > 0 ? d : 0, w = d < 0 ? -d : 0; if ((int)i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; } o[i] = l == 0 ? 100.0 : 100.0 - 100.0 / (1.0 + g / l); } return o; }
static void msd(const std::vector<double>& c, int n, double& m, double& sd) { m = 0; sd = 0; if ((int)c.size() < n) return; double s = 0, q = 0; for (size_t i = c.size() - n; i < c.size(); i++) { s += c[i]; q += c[i] * c[i]; } m = s / n; sd = std::sqrt(std::max(q / n - m * m, 0.0)); }
static double zscore(const std::vector<double>& c, int n) { if ((int)c.size() < n) return 0; double s = 0, q = 0; for (size_t i = c.size() - n; i < c.size(); i++) { s += c[i]; q += c[i] * c[i]; } double m = s / n, sd = std::sqrt(std::max(q / n - m * m, 0.0)); return sd > 0 ? (c.back() - m) / sd : 0; }
static void analyse(const std::string& sym, const std::string& tf, const std::vector<Bar>& B) {
  size_t n = B.size(); if (n < 60) { printf("{\"sym\":\"%s\",\"tf\":\"%s\",\"err\":\"need 60 bars\"}\n", sym.c_str(), tf.c_str()); return; }
  std::vector<double> c(n), h(n), l(n), v(n); for (size_t i = 0; i < n; i++) { c[i] = B[i].c; h[i] = B[i].h; l[i] = B[i].l; v[i] = B[i].v; }
  double atr = 0, trS = 0, pS = 0, mS = 0, adx = 0;
  for (size_t i = 1; i < n; i++) { double tr = std::max({h[i] - l[i], std::fabs(h[i] - c[i - 1]), std::fabs(l[i] - c[i - 1])}); atr = i < 15 ? (atr * (i - 1) + tr) / i : (atr * 13 + tr) / 14;
    double up = h[i] - h[i - 1], dn = l[i - 1] - l[i], pdm = (up > dn && up > 0) ? up : 0, mdm = (dn > up && dn > 0) ? dn : 0; trS = trS - trS / 14 + tr; pS = pS - pS / 14 + pdm; mS = mS - mS / 14 + mdm;
    double pdi = trS ? 100 * pS / trS : 0, mdi = trS ? 100 * mS / trS : 0, dx = (pdi + mdi) ? 100 * std::fabs(pdi - mdi) / (pdi + mdi) : 0; adx = adx + (dx - adx) / 14; }
  std::vector<double> r = rsiW(c, 14), e8 = ema(c, 8), e21 = ema(c, 21), e55 = ema(c, 55); size_t L = n - 1;
  int align = (e8[L] > e21[L] && e21[L] > e55[L]) ? 1 : (e8[L] < e21[L] && e21[L] < e55[L]) ? -1 : 0;
  double hi20 = -1e300, lo20 = 1e300; for (size_t i = n - 21; i < L; i++) { hi20 = std::max(hi20, h[i]); lo20 = std::min(lo20, l[i]); }
  double va = 0; for (size_t i = n - 21; i < L; i++) va += v[i]; va /= 20; double vr = va > 0 ? v[L] / va : 1;
  double roc = atr > 0 ? (c[L] - c[L - 6]) / atr : 0; int dir = roc > 0 ? 1 : roc < 0 ? -1 : 0;
  double s = 0; s += std::min(3.0, std::fabs(roc) * 0.75); s += std::min(2.0, std::max(0.0, (adx - 15) / 10.0)); s += (align == dir && dir != 0) ? 2.0 : 0.0;
  s += std::min(1.5, std::max(0.0, vr - 1.0)); bool brk = dir > 0 ? c[L] > hi20 : dir < 0 ? c[L] < lo20 : false; s += brk ? 1.0 : 0.0;
  double rr = dir > 0 ? r[L] : 100 - r[L]; s += (rr >= 55 && rr <= 78) ? 0.5 : 0.0; s = std::min(10.0, s);
  int div = 0; std::vector<size_t> ph, pl;
  for (size_t i = n - 40; i + 3 < n; i++) { bool isH = true, isL = true; for (int k = 1; k <= 3; k++) { if (h[i] <= h[i - k] || h[i] < h[i + k]) isH = false; if (l[i] >= l[i - k] || l[i] > l[i + k]) isL = false; } if (isH) ph.push_back(i); if (isL) pl.push_back(i); }
  if (ph.size() >= 2) { size_t a = ph[ph.size() - 2], b = ph.back(); if (h[b] > h[a] && r[b] < r[a] - 2) div = -1; }
  if (pl.size() >= 2) { size_t a = pl[pl.size() - 2], b = pl.back(); if (l[b] < l[a] && r[b] > r[a] + 2 && (div == 0 || ph.empty() || b > ph.back())) div = 1; }
  double sm = 0, sq = 0; for (size_t i = n - 20; i < n; i++) { sm += c[i]; sq += c[i] * c[i]; } double mu = sm / 20, sd = std::sqrt(std::max(sq / 20 - mu * mu, 0.0)), bbw = mu > 0 ? 400 * sd / mu : 0;
  double m48, s48; msd(c, 48, m48, s48);
  printf("{\"sym\":\"%s\",\"tf\":\"%s\",\"t\":%.0f,\"close\":%.10g,\"atr\":%.10g,\"atr_pct\":%.4f,\"rsi\":%.2f,\"adx\":%.2f,\"z20\":%.3f,\"z48\":%.3f,\"ema_align\":%d,\"mom_score\":%.2f,\"mom_dir\":%d,\"div\":%d,\"vol_ratio\":%.3f,\"bb_width\":%.4f,\"hi20\":%.10g,\"lo20\":%.10g,\"ema21\":%.10g,\"ema55\":%.10g,\"m48\":%.10g,\"sd48\":%.10g}\n",
    sym.c_str(), tf.c_str(), B[L].t, c[L], atr, c[L] > 0 ? 100 * atr / c[L] : 0, r[L], adx, zscore(c, 20), zscore(c, 48), align, s, dir, div, vr, bbw, hi20, lo20, e21[L], e55[L], m48, s48);
}
int main() { std::ios::sync_with_stdio(false); std::string tag, sym, tf; size_t cnt;
  while (std::cin >> tag) { if (tag != "S") continue; if (!(std::cin >> sym >> tf >> cnt)) break; std::vector<Bar> B(cnt); for (size_t i = 0; i < cnt; i++) std::cin >> B[i].t >> B[i].o >> B[i].h >> B[i].l >> B[i].c >> B[i].v; analyse(sym, tf, B); }
  return 0; }
