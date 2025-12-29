import { createServer } from "http";
import { config } from "dotenv";

// Load biến môi trường từ file .env
config();

// Đọc cấu hình từ environment variables
const port = process.env.PORT || 3000;
const ALLOWED_ORIGIN = process.env.CLIENT_URL || "*";

// Biến lưu trữ dữ liệu (giả lập database)
let dataStore = [];

// Helper function để gửi JSON response
function serverResponse(res, data) {
    res.writeHead(data.status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
}

// Helper function để parse request body
function getRequestBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", (chunk) => {
            body += chunk.toString();
        });
        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(error);
            }
        });
    });
}

// Tạo HTTP server
const server = createServer(async (req, res) => {
    // Cấu hình CORS headers
    res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
    );
    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
    );

    // Xử lý preflight request
    if (req.method === "OPTIONS") {
        res.writeHead(200);
        res.end();
        return;
    }

    // Route homepage
    if (req.url === "/" && req.method === "GET") {
        serverResponse(res, {
            status: 200,
            message: "API đang hoạt động!",
            endpoints: {},
        });
        return;
    }

    // GET: Lấy tất cả dữ liệu
    if (req.url === "/api/data" && req.method === "GET") {
        serverResponse(res, {
            status: 200,
            data: dataStore,
            total: dataStore.length,
        });
        return;
    }

    // GET: Lấy dữ liệu theo ID
    // Giải thích biểu thức chính quy (Regex) ( /^\/api\/data\/\d+$/ ):
    /* 
    -- ( / ) bắt đầu và kết thúc regex
    -- ( ^ ) Bắt đầu chuỗi (phải khớp từ đầu)
    -- ( \/api\/data\/ ) Khớp chính xác chuỗi "/api/data/"
    -- ( \d+ ) Khớp 1 hoặc nhiều chữ số (0-9)
    -- ( $ ) Kết thúc chuỗi (phải khớp đến cuối)
    */
    if (req.url.match(/^\/api\/data\/\d+$/) && req.method === "GET") {
        const id = parseInt(req.url.split("/")[3]);
        const item = dataStore.find((item) => item.id === id);

        if (!item) {
            serverResponse(res, {
                status: 404,
                error: `Không tìm thấy item với id: ${id}`,
            });
            return;
        }

        serverResponse(res, {
            status: 200,
            data: item,
        });
        return;
    }

    // POST: Tạo dữ liệu mới
    if (req.url === "/api/data" && req.method === "POST") {
        try {
            const newData = await getRequestBody(req);

            // Validate dữ liệu
            if (!newData.name) {
                serverResponse(res, {
                    status: 400,
                    error: "Thiếu trường bắt buộc: 'name'",
                });
                return;
            }

            // Tạo item mới
            const newItem = {
                id:
                    dataStore.length > 0
                        ? Math.max(...dataStore.map((i) => i.id)) + 1
                        : 1,
                name: newData.name,
                description: newData.description || "",
                createdAt: new Date().toISOString(),
            };

            dataStore.push(newItem);

            serverResponse(res, {
                status: 201,
                message: "Tạo thành công!",
                data: newItem,
            });
        } catch (error) {
            serverResponse(res, {
                status: 400,
                error: "JSON không hợp lệ",
            });
        }
        return;
    }

    // PUT: Cập nhật dữ liệu theo ID
    if (req.url.match(/^\/api\/data\/\d+$/) && req.method === "PUT") {
        try {
            const id = parseInt(req.url.split("/")[3]);
            const updateData = await getRequestBody(req);

            const index = dataStore.findIndex((item) => item.id === id);

            if (index === -1) {
                serverResponse(res, {
                    status: 404,
                    error: `Không tìm thấy item với id: ${id}`,
                });
                return;
            }

            // Cập nhật item
            dataStore[index] = {
                ...dataStore[index],
                ...updateData,
                id: id, // Giữ nguyên ID
                updatedAt: new Date().toISOString(),
            };

            serverResponse(res, {
                status: 200,
                message: "Cập nhật thành công!",
                data: dataStore[index],
            });
        } catch (error) {
            serverResponse(res, {
                status: 400,
                error: "JSON không hợp lệ",
            });
        }
        return;
    }

    // DELETE: Xóa dữ liệu theo ID
    if (req.url.match(/^\/api\/data\/\d+$/) && req.method === "DELETE") {
        const id = parseInt(req.url.split("/")[3]);
        const index = dataStore.findIndex((item) => item.id === id);

        if (index === -1) {
            serverResponse(res, {
                status: 404,
                error: `Không tìm thấy item với id: ${id}`,
            });
            return;
        }

        const deletedItem = dataStore.splice(index, 1)[0];

        serverResponse(res, {
            status: 200,
            message: "Xóa thành công!",
            data: deletedItem,
        });
        return;
    }

    // Route 404 - không tìm thấy
    serverResponse(res, {
        status: 404,
        error: "Route không tồn tại",
    });
});

// Khởi động server
server.listen(port, () => {
    console.log(`✅ Server đang chạy tại http://localhost:${port}`);
    console.log(`🌐 Cho phép CORS từ: ${ALLOWED_ORIGIN}`);
    console.log(`📦 Dữ liệu ban đầu: ${dataStore.length} items`);
});
