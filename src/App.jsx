import { useState, useEffect, useRef } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart, ReferenceLine } from "recharts";

const MOCK_STOCKS = {
  "삼성전자": { ticker: "005930", price: 73400, change: +1.2, market: "KOSPI", sector: "반도체", cap: "437조" },
  "SK하이닉스": { ticker: "000660", price: 198500, change: -0.8, market: "KOSPI", sector: "반도체", cap: "144조" },
  "NAVER": { ticker: "035420", price: 181500, change: +2.1, market: "KOSPI", sector: "IT", cap: "29조" },
  "카카오": { ticker: "035720", price: 37100, change: -1.5, market: "KOSPI", sector: "IT", cap: "16조" },
  "LG에너지솔루션": { ticker: "373220", price: 315000, change: +0.5, market: "KOSPI", sector: "배터리", cap: "73조" },
  "현대차": { ticker: "005380", price: 238000, change: +0.3, market: "KOSPI", sector: "자동차", cap: "50조" },
  "APPLE": { ticker: "AAPL", price: 227.8, change: +0.9, market: "NASDAQ", sector: "IT", cap: "$3.4T" },
  "NVIDIA": { ticker: "NVDA", price: 134.5, change: +2.4, market: "NASDAQ", sector: "반도체", cap: "$3.3T" },
  "TESLA": { ticker: "TSLA", price: 248.3, change: -1.2, market: "NASDAQ", sector: "전기차", cap: "$795B" },
};

const MOCK_NEWS = {
  "삼성전자": [
    { title: "삼성전자, 3nm 2세대 칩 양산 본격화… HBM4 공급 확대", time: "2시간 전", source: "한국경제", sentiment: "positive" },
    { title: "삼성전자 반도체 부문 흑자전환 성공, 시장 예상 웃돌아", time: "5시간 전", source: "매일경제", sentiment: "positive" },
    { title: "외국인, 삼성전자 3거래일 연속 순매수... 반도체 사이클 기대감", time: "8시간 전", source: "조선비즈", sentiment: "positive" },
    { title: "삼성전자 파운드리 점유율 하락, TSMC와 격차 벌어져", time: "1일 전", source: "전자신문", sentiment: "negative" },
  ],
  "SK하이닉스": [
    { title: "SK하이닉스, HBM3E 엔비디아 독점 공급 연장 합의", time: "1시간 전", source: "이데일리", sentiment: "positive" },
    { title: "AI 수요 폭발에 SK하이닉스 올해 영업이익 20조 돌파 전망", time: "4시간 전", source: "한국경제", sentiment: "positive" },
    { title: "SK하이닉스, 내년 설비투자 20% 확대 계획 발표", time: "6시간 전", source: "연합뉴스", sentiment: "neutral" },
  ],
  "NVIDIA": [
    { title: "NVIDIA Blackwell GPU demand exceeds supply, CEO confirms", time: "30 min ago", source: "Bloomberg", sentiment: "positive" },
    { title: "NVIDIA Q4 revenue beats estimates by $2B on AI chip surge", time: "3h ago", source: "Reuters", sentiment: "positive" },
    { title: "US export restrictions may limit NVIDIA China sales further", time: "7h ago", source: "WSJ", sentiment: "negative" },
  ],
  "APPLE": [
    { title: "Apple Intelligence features drive record iPhone 16 upgrades", time: "1h ago", source: "9to5Mac", sentiment: "positive" },
    { title: "Apple Q1 2026 revenue hits $124B, services segment up 14%", time: "5h ago", source: "CNBC", sentiment: "positive" },
    { title: "EU fines Apple €500M over App Store compliance issues", time: "9h ago", source: "FT", sentiment: "negative" },
  ],
  "default": [
    { title: "코스피, 외국인 매수세에 2600선 회복… 반도체·IT 강세", time: "1시간 전", source: "연합뉴스", sentiment: "positive" },
    { title: "Fed 의사록 공개, 추가 금리인하 신중론 재확인", time: "3시간 전", source: "한국경제", sentiment: "neutral" },
    { title: "원달러 환율 1,340원대 안착… 외국인 자금 유입 기대", time: "6시간 전", source: "매일경제", sentiment: "positive" },
    { title: "2025 글로벌 AI 투자 사이클 본격화, 수혜주 선별 전략은?", time: "1일 전", source: "조선비즈", sentiment: "neutral" },
  ]
};

function generateChartData(basePrice, change) {
  const data = [];
  let price = basePrice * 0.95;
  for (let i = 0; i < 30; i++) {
    const trend = change > 0 ? 0.003 : -0.002;
    price = price * (1 + trend + (Math.random() - 0.48) * 0.008);
    data.push({ day: i + 1, price: Math.round(price * 100) / 100 });
  }
  data.push({ day: 31, price: basePrice });
  return data;
}

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: "#1a1f2e", border: "1px solid #2d3748", borderRadius: 8, padding: "8px 14px" }}>
        <p style={{ color: "#a0aec0", fontSize: 11, margin: 0 }}>가격</p>
        <p style={{ color: "#e2e8f0", fontSize: 14, fontWeight: 700, margin: 0 }}>
          {typeof payload[0].value === 'number' && payload[0].value > 1000
            ? payload[0].value.toLocaleString() + "원"
            : "$" + payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

export default function StockDashboard() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [aiReport, setAiReport] = useState("");
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeTab, setActiveTab] = useState("ai");
  const inputRef = useRef(null);

  useEffect(() => {
    if (query.length > 0) {
      const filtered = Object.keys(MOCK_STOCKS).filter(k =>
        k.toLowerCase().includes(query.toLowerCase()) ||
        MOCK_STOCKS[k].ticker.toLowerCase().includes(query.toLowerCase())
      );
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [query]);

  const selectStock = async (name) => {
    const stock = MOCK_STOCKS[name];
    setSelected({ name, ...stock });
    setQuery(name);
    setShowSuggestions(false);
    setChartData(generateChartData(stock.price, stock.change));
    setActiveTab("ai");
    setAiReport("");
    setLoading(true);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
                      "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
                      "anthropic-version": "2023-06-01",
                      "anthropic-dangerous-direct-browser-access": "true",
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `당신은 전문 주식 애널리스트입니다. 다음 종목에 대한 투자 분석 리포트를 작성해주세요.

종목명: ${name}
티커: ${stock.ticker}
현재가: ${stock.price.toLocaleString()}
등락률: ${stock.change > 0 ? "+" : ""}${stock.change}%
섹터: ${stock.sector}
시장: ${stock.market}
시가총액: ${stock.cap}

아래 형식으로 한국어로 작성해주세요 (마크다운 없이 텍스트만):

[종합 투자의견]
매수/중립/매도 중 하나와 간단한 근거 1-2문장

[핵심 투자 포인트]
• 포인트 1 (구체적인 수치나 근거 포함)
• 포인트 2
• 포인트 3

[리스크 요인]
• 리스크 1
• 리스크 2

[목표주가 및 전망]
3~6개월 단기 전망과 목표주가를 제시해주세요.

※ 본 리포트는 AI가 생성한 참고용 분석이며, 실제 투자 결정은 본인 판단 하에 이루어져야 합니다.`
          }]
        })
      });
      const data = await res.json();
      const text = data.content?.find(c => c.type === "text")?.text || "분석 리포트 생성에 실패했습니다.";
      setAiReport(text);
    } catch (e) {
      setAiReport("AI 리포트를 불러오는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    }
    setLoading(false);
  };

  const news = selected ? (MOCK_NEWS[selected.name] || MOCK_NEWS["default"]) : MOCK_NEWS["default"];
  const isUp = selected?.change >= 0;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0d1117",
      fontFamily: "'IBM Plex Sans KR', 'Noto Sans KR', sans-serif",
      color: "#e2e8f0",
      padding: "0",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Noto+Sans+KR:wght@300;400;500;700&display=swap" rel="stylesheet" />

      {/* Header */}
      <header style={{
        borderBottom: "1px solid #1e2736",
        padding: "16px 32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#0d1117",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, #3b82f6, #06b6d4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, fontWeight: 700
          }}>📈</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.3px" }}>StockAI</div>
            <div style={{ fontSize: 10, color: "#4a5568", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>POWERED BY CLAUDE</div>
          </div>
        </div>

        {/* Search */}
        <div style={{ position: "relative", width: 340 }}>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#4a5568", fontSize: 14 }}>🔍</span>
            <input
              ref={inputRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onFocus={() => query && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="종목명 또는 티커 검색 (예: 삼성전자, NVDA)"
              style={{
                width: "100%", boxSizing: "border-box",
                background: "#161b27", border: "1px solid #2d3748",
                borderRadius: 10, padding: "10px 14px 10px 38px",
                color: "#e2e8f0", fontSize: 13, outline: "none",
                transition: "border 0.2s",
              }}
              onMouseEnter={e => e.target.style.borderColor = "#3b82f6"}
              onMouseLeave={e => e.target.style.borderColor = "#2d3748"}
            />
          </div>
          {showSuggestions && suggestions.length > 0 && (
            <div style={{
              position: "absolute", top: "110%", left: 0, right: 0,
              background: "#161b27", border: "1px solid #2d3748",
              borderRadius: 10, overflow: "hidden", zIndex: 200,
              boxShadow: "0 8px 30px rgba(0,0,0,0.5)"
            }}>
              {suggestions.map(name => (
                <div
                  key={name}
                  onMouseDown={() => selectStock(name)}
                  style={{
                    padding: "10px 16px", cursor: "pointer",
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    transition: "background 0.15s",
                    fontSize: 13
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "#1a2035"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  <span style={{ fontWeight: 500 }}>{name}</span>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: "#4a5568", fontFamily: "'IBM Plex Mono', monospace" }}>{MOCK_STOCKS[name].ticker}</span>
                    <span style={{
                      fontSize: 11, padding: "2px 7px", borderRadius: 4,
                      background: "#1e2736", color: "#64748b"
                    }}>{MOCK_STOCKS[name].market}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ fontSize: 12, color: "#4a5568", fontFamily: "'IBM Plex Mono', monospace" }}>
          {new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })}
        </div>
      </header>

      <div style={{ padding: "28px 32px", maxWidth: 1200, margin: "0 auto" }}>

        {/* Stock Info Card */}
        {selected ? (
          <div style={{
            background: "linear-gradient(135deg, #161b27 0%, #1a2035 100%)",
            border: "1px solid #2d3748",
            borderRadius: 16, padding: "24px 28px",
            marginBottom: 24,
            display: "flex", justifyContent: "space-between", alignItems: "center",
            flexWrap: "wrap", gap: 20
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0 }}>{selected.name}</h1>
                <span style={{
                  background: "#1e2736", color: "#64748b",
                  fontSize: 12, padding: "3px 9px", borderRadius: 6,
                  fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5
                }}>{selected.ticker}</span>
                <span style={{
                  background: "#1e2736", color: "#94a3b8",
                  fontSize: 11, padding: "3px 9px", borderRadius: 6
                }}>{selected.market} · {selected.sector}</span>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
                <span style={{ fontSize: 36, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-1px" }}>
                  {typeof selected.price === 'number' && selected.price > 1000
                    ? selected.price.toLocaleString() + "원"
                    : "$" + selected.price.toLocaleString()}
                </span>
                <span style={{
                  fontSize: 16, fontWeight: 600,
                  color: isUp ? "#34d399" : "#f87171",
                  fontFamily: "'IBM Plex Mono', monospace"
                }}>
                  {isUp ? "▲" : "▼"} {Math.abs(selected.change)}%
                </span>
              </div>
              <div style={{ fontSize: 12, color: "#4a5568", marginTop: 4 }}>시가총액 {selected.cap}</div>
            </div>

            {/* Mini Chart */}
            <div style={{ width: 280, height: 80 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorUp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isUp ? "#34d399" : "#f87171"} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={isUp ? "#34d399" : "#f87171"} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="price" stroke={isUp ? "#34d399" : "#f87171"} strokeWidth={2} fill="url(#colorUp)" dot={false} />
                  <Tooltip content={<CustomTooltip />} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div style={{
            background: "#161b27", border: "1px dashed #2d3748",
            borderRadius: 16, padding: "40px",
            marginBottom: 24, textAlign: "center"
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
            <div style={{ fontSize: 16, color: "#94a3b8", marginBottom: 8 }}>종목을 검색하여 AI 분석을 시작하세요</div>
            <div style={{ fontSize: 12, color: "#4a5568" }}>삼성전자, SK하이닉스, NVIDIA, APPLE 등을 검색해보세요</div>
          </div>
        )}

        {/* Content Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20 }}>

          {/* Left: AI Report + News Tabs */}
          <div style={{ background: "#161b27", border: "1px solid #2d3748", borderRadius: 16, overflow: "hidden" }}>
            {/* Tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #2d3748" }}>
              {[
                { id: "ai", label: "🤖 AI 분석 리포트" },
                { id: "news", label: "📰 뉴스 & 공시" }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: "14px 22px", background: "none", border: "none",
                    cursor: "pointer", fontSize: 13, fontWeight: activeTab === tab.id ? 600 : 400,
                    color: activeTab === tab.id ? "#60a5fa" : "#64748b",
                    borderBottom: activeTab === tab.id ? "2px solid #60a5fa" : "2px solid transparent",
                    transition: "all 0.2s"
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ padding: "24px" }}>
              {activeTab === "ai" && (
                <div>
                  {!selected && (
                    <div style={{ textAlign: "center", padding: "40px 0", color: "#4a5568" }}>
                      <div style={{ fontSize: 32, marginBottom: 12 }}>🤖</div>
                      <div style={{ fontSize: 14 }}>종목을 선택하면 AI가 자동으로 분석 리포트를 생성합니다</div>
                    </div>
                  )}
                  {selected && loading && (
                    <div style={{ textAlign: "center", padding: "40px 0" }}>
                      <div style={{
                        width: 40, height: 40, border: "3px solid #1e2736",
                        borderTop: "3px solid #3b82f6",
                        borderRadius: "50%", margin: "0 auto 16px",
                        animation: "spin 0.8s linear infinite"
                      }} />
                      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                      <div style={{ fontSize: 14, color: "#64748b" }}>Claude AI가 {selected.name} 분석 중...</div>
                    </div>
                  )}
                  {selected && !loading && aiReport && (
                    <div style={{ lineHeight: 1.85, fontSize: 14, color: "#cbd5e1" }}>
                      {aiReport.split("\n").map((line, i) => {
                        if (line.startsWith("[") && line.endsWith("]")) {
                          return <div key={i} style={{
                            color: "#60a5fa", fontWeight: 700, fontSize: 13,
                            marginTop: i > 0 ? 20 : 0, marginBottom: 8,
                            display: "flex", alignItems: "center", gap: 6
                          }}>
                            <span style={{ width: 3, height: 14, background: "#3b82f6", borderRadius: 2, display: "inline-block" }} />
                            {line.slice(1, -1)}
                          </div>;
                        }
                        if (line.startsWith("•")) {
                          return <div key={i} style={{ paddingLeft: 16, marginBottom: 4, display: "flex", gap: 8 }}>
                            <span style={{ color: "#3b82f6", flexShrink: 0 }}>•</span>
                            <span>{line.slice(1).trim()}</span>
                          </div>;
                        }
                        if (line.startsWith("※")) {
                          return <div key={i} style={{
                            fontSize: 11, color: "#4a5568", marginTop: 20,
                            padding: "10px 14px", background: "#0d1117",
                            borderRadius: 8, borderLeft: "2px solid #2d3748"
                          }}>{line}</div>;
                        }
                        return line ? <p key={i} style={{ margin: "4px 0" }}>{line}</p> : <br key={i} />;
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "news" && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div style={{ fontSize: 12, color: "#4a5568" }}>
                      {selected ? `${selected.name} 관련 최신 뉴스` : "시장 주요 뉴스"}
                    </div>
                    <div style={{ fontSize: 11, color: "#4a5568", fontFamily: "'IBM Plex Mono', monospace" }}>
                      {new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })} 기준
                    </div>
                  </div>
                  {news.map((item, i) => (
                    <div key={i} style={{
                      padding: "14px 0",
                      borderBottom: i < news.length - 1 ? "1px solid #1e2736" : "none",
                      display: "flex", gap: 12, alignItems: "flex-start"
                    }}>
                      <div style={{
                        width: 6, height: 6, borderRadius: "50%", flexShrink: 0, marginTop: 6,
                        background: item.sentiment === "positive" ? "#34d399" : item.sentiment === "negative" ? "#f87171" : "#64748b"
                      }} />
                      <div>
                        <div style={{ fontSize: 13, color: "#e2e8f0", marginBottom: 4, lineHeight: 1.5 }}>{item.title}</div>
                        <div style={{ display: "flex", gap: 10, fontSize: 11, color: "#4a5568" }}>
                          <span style={{ color: "#60a5fa" }}>{item.source}</span>
                          <span>{item.time}</span>
                          <span style={{
                            padding: "1px 7px", borderRadius: 4,
                            background: item.sentiment === "positive" ? "#0d2818" : item.sentiment === "negative" ? "#2d0d0d" : "#1e2736",
                            color: item.sentiment === "positive" ? "#34d399" : item.sentiment === "negative" ? "#f87171" : "#64748b",
                          }}>
                            {item.sentiment === "positive" ? "긍정" : item.sentiment === "negative" ? "부정" : "중립"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Quick Access */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Popular Stocks */}
            <div style={{ background: "#161b27", border: "1px solid #2d3748", borderRadius: 16, padding: "20px" }}>
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600, letterSpacing: 1, marginBottom: 14, textTransform: "uppercase" }}>
                인기 종목
              </div>
              {Object.entries(MOCK_STOCKS).slice(0, 6).map(([name, stock]) => (
                <div
                  key={name}
                  onClick={() => { setQuery(name); selectStock(name); }}
                  style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "10px 0", cursor: "pointer",
                    borderBottom: "1px solid #1a2035",
                    transition: "opacity 0.15s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = 0.7}
                  onMouseLeave={e => e.currentTarget.style.opacity = 1}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{name}</div>
                    <div style={{ fontSize: 10, color: "#4a5568", fontFamily: "'IBM Plex Mono', monospace" }}>{stock.ticker}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>
                      {stock.price > 1000 ? stock.price.toLocaleString() : stock.price}
                    </div>
                    <div style={{ fontSize: 11, color: stock.change >= 0 ? "#34d399" : "#f87171", fontFamily: "'IBM Plex Mono', monospace" }}>
                      {stock.change >= 0 ? "+" : ""}{stock.change}%
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Market Summary */}
            <div style={{ background: "#161b27", border: "1px solid #2d3748", borderRadius: 16, padding: "20px" }}>
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600, letterSpacing: 1, marginBottom: 14, textTransform: "uppercase" }}>
                시장 현황
              </div>
              {[
                { name: "KOSPI", value: "2,614.30", change: "+0.8%", up: true },
                { name: "KOSDAQ", value: "762.45", change: "+1.2%", up: true },
                { name: "S&P 500", value: "5,702.31", change: "-0.3%", up: false },
                { name: "NASDAQ", value: "18,124.97", change: "+0.5%", up: true },
              ].map((m, i) => (
                <div key={i} style={{
                  display: "flex", justifyContent: "space-between",
                  padding: "9px 0", borderBottom: i < 3 ? "1px solid #1a2035" : "none"
                }}>
                  <span style={{ fontSize: 13, color: "#94a3b8" }}>{m.name}</span>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: 13, fontFamily: "'IBM Plex Mono', monospace", marginRight: 10 }}>{m.value}</span>
                    <span style={{ fontSize: 12, color: m.up ? "#34d399" : "#f87171", fontFamily: "'IBM Plex Mono', monospace" }}>{m.change}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Disclaimer */}
            <div style={{
              background: "#0d1117", border: "1px solid #1e2736",
              borderRadius: 12, padding: "14px 16px"
            }}>
              <div style={{ fontSize: 11, color: "#374151", lineHeight: 1.6 }}>
                ⚠️ 본 서비스는 투자 참고 목적으로만 제공되며, 투자 권유가 아닙니다. 모든 투자 결정은 본인 판단과 책임 하에 이루어져야 합니다. 주식 투자에는 원금 손실의 위험이 있습니다.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}