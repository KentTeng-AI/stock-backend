/**
 * Node.js Backend for Stock Data Retrieval
 * Expert Design by Senior Backend Developer
 * * Dependencies: express, axios, cors
 * Installation: npm install express axios cors
 * Run: node server.js
 */

const express = require('express');
const axios = require('axios'); // 使用 axios 處理 HTTP 請求，比原生 fetch 提供更好的錯誤控管
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware 設定
app.use(cors()); // 允許跨網域請求，這對前後端分離架構至關重要
app.use(express.json());

/**
 * Health Check Route
 * 用於確認伺服器是否存活
 */
app.get('/', (req, res) => {
    res.send({ status: 'Server is running', timestamp: new Date() });
});

/**
 * 主要股票 API 路由
 * 接收前端傳來的 stockNo，向 TWSE 查詢後回傳
 */
// STOCK-START
app.get('/api/stock', async (req, res) => {
    try {
        // 1. 取得前端傳來的股票代號 (假設使用 Query String，例如: /api/stock?stockNo=00662)
        const stockNo = req.query.stockNo;

        // 資深開發者習慣：先做輸入驗證 (Input Validation)
        if (!stockNo) {
            return res.status(400).json({
                success: false,
                message: "Missing 'stockNo' parameter."
            });
        }

        console.log(`Fetching data for stock: ${stockNo}`);

        // 2. 構建目標 URL
        const twseUrl = `https://www.twse.com.tw/exchangeReport/STOCK_DAY?response=json&stockNo=${stockNo}`;

        // 3. 向 TWSE 發送請求
        // 設定 timeout 避免因為外部服務卡住而導致我們的服務資源耗盡
        const response = await axios.get(twseUrl, {
            timeout: 5000 
        });

        const stockData = response.data;

        // 4. 檢查 TWSE 的業務邏輯錯誤
        // TWSE 即使查無資料有時也會回傳 200 OK，但 stat 欄位會顯示錯誤訊息
        if (stockData.stat !== 'OK') {
            return res.status(404).json({
                success: false,
                message: stockData.stat,
                original_data: stockData // 保留原始回應供除錯
            });
        }

        // 5. 回傳成功資料至前端
        res.status(200).json({
            success: true,
            data: stockData
        });

    } catch (error) {
        // 錯誤處理 (Error Handling)
        console.error('TWSE API Error:', error.message);
        
        // 區分錯誤類型，回傳適當的 HTTP 狀態碼
        if (error.code === 'ECONNABORTED') {
            return res.status(504).json({ success: false, message: "Upstream API timeout" });
        }
        
        res.status(500).json({
            success: false,
            message: "Internal Server Error while fetching stock data."
        });
    }
});
// STOCK-END

// 啟動伺服器
app.listen(PORT, () => {
    console.log(`Backend server is running on http://localhost:${PORT}`);
});