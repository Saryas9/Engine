const http = require('http');
const axios = require('axios');

// ==========================================
// [1] Keep-Alive Server (for Render)
// ==========================================
http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Professor Agent 8-Line VWAP Engine is Running 24/7\n');
}).listen(process.env.PORT || 3000, () => {
    console.log("🌐 Keep-Alive server is active.");
});

// ==========================================
// [2] Main Configuration
// ==========================================
const SYMBOL = 'BTCUSDT'; 
const INTERVAL = '15m'; 
const WEBHOOK_URL = 'https://pro-agent.vercel.app/api/webhook'; 
const SYSTEM_PASSCODE = 'Professor_Agent_001';

// ==========================================
// [3] Fetch Data from Binance (Limit 500)
// ==========================================
async function fetchMarketData() {
    try {
        // Must fetch at least 500 candles because our largest VWAP is 360
        const response = await axios.get(`https://api.binance.com/api/v3/klines`, {
            params: { symbol: SYMBOL, interval: INTERVAL, limit: 500 }
        });
        
        const klines = response.data.map(candle => ({
            high: parseFloat(candle[2]),
            low: parseFloat(candle[3]),
            close: parseFloat(candle[4]),
            volume: parseFloat(candle[5])
        }));
        
        return klines;
    } catch (error) {
        console.error("❌ Error fetching Binance data:", error.message);
        return null;
    }
}

// ==========================================
// [4] Rolling VWAP Calculation Function
// ==========================================
function calculateVWAP(klines, period) {
    let sumPriceVolume = 0;
    let sumVolume = 0;
    
    // Extract only the number of candles specified for the period
    const recentKlines = klines.slice(-period);
    
    for (let k of recentKlines) {
        const hlc3 = (k.high + k.low + k.close) / 3;
        sumPriceVolume += hlc3 * k.volume;
        sumVolume += k.volume;
    }
    return sumPriceVolume / sumVolume;
}

// ==========================================
// [5] 8-Line VWAP Analysis Brain
// ==========================================
function analyzeMarket(klines) {
    const latestClose = klines[klines.length - 1].close;

    // Calculate all 8 lines
    const v1 = calculateVWAP(klines, 45);
    const v2 = calculateVWAP(klines, 90);
    const v3 = calculateVWAP(klines, 135);
    const v4 = calculateVWAP(klines, 180);
    const v5 = calculateVWAP(klines, 225);
    const v6 = calculateVWAP(klines, 270);
    const v7 = calculateVWAP(klines, 315);
    const v8 = calculateVWAP(klines, 360);

    // Display quick report in terminal
    console.log(`📊 Price: $${latestClose} | V1: ${v1.toFixed(1)} | V4: ${v4.toFixed(1)} | V8: ${v8.toFixed(1)}`);

    // Long Condition: All lines are aligned upwards and price is above the first line
    const isLong = v1 > v2 && v2 > v3 && v3 > v4 && v4 > v5 && v5 > v6 && v6 > v7 && v7 > v8 && latestClose > v1;
    
    // Short Condition: All lines are aligned downwards and price is below the first line
    const isShort = v1 < v2 && v2 < v3 && v3 < v4 && v4 < v5 && v5 < v6 && v6 < v7 && v7 < v8 && latestClose < v1;

    if (isLong) {
        return { signal: 'Long Entry', price: latestClose };
    } else if (isShort) {
        return { signal: 'Short Entry', price: latestClose };
    }
    
    return null;
}

// ==========================================
// [6] Send Signal to Vercel
// ==========================================
async function sendToProfessorAgent(signalData) {
    const payload = {
        system_passcode: SYSTEM_PASSCODE,
        market_pair: SYMBOL,
        timeframe: INTERVAL,
        action_type: signalData.signal,
        entry_price: signalData.price,
        vwap_confluence: "8-Line Alignment Active",
        current_time: new Date().toISOString()
    };

    try {
        console.log(`🚀 8-Line alignment achieved (${signalData.signal})! Sending signal to Vercel...`);
        const response = await axios.post(WEBHOOK_URL, payload);
        console.log("✅ Professor's Response:\n", response.data.analysis);
    } catch (error) {
        console.error("❌ Error sending signal:", error.message);
    }
}

// ==========================================
// [7] Engine Loop Execution
// ==========================================
async function runEngine() {
    console.log(`\n⚙️ 8-Line VWAP Engine running on ${SYMBOL} - Monitoring every 5 minutes...`);
    
    // Checking function
    const checkMarket = async () => {
        const klines = await fetchMarketData();
        if (klines) {
            const analysis = analyzeMarket(klines);
            if (analysis) await sendToProfessorAgent(analysis);
        }
    };

    // Initial check
    await checkMarket();

    // Continuous checking (every 5 minutes)
    setInterval(checkMarket, 5 * 60 * 1000); 
}

runEngine();