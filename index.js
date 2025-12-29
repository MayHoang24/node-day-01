const API_URL = "http://localhost:3000/api/data";
let editingId = null;

// Kiểm tra kết nối API
async function checkAPI() {
    try {
        const res = await fetch("http://localhost:3000/");
        const data = await res.json();
        document.getElementById(
            "apiStatus"
        ).innerHTML = `✅ ${data.message} <span class="method-badge badge-get">GET</span>`;
    } catch (error) {
        document.getElementById("apiStatus").innerHTML =
            "❌ Không kết nối được API (Chạy server trước!)";
    }
}

// GET: Lấy tất cả todos
async function loadTodos() {
    try {
        const res = await fetch(API_URL);
        const data = await res.json();

        const list = document.getElementById("todoList");

        if (data.data.length === 0) {
            list.innerHTML = `
                        <div class="empty-state">
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"/>
                            </svg>
                            <h3>Chưa có công việc nào</h3>
                            <p>Thêm công việc đầu tiên của bạn!</p>
                        </div>
                    `;
            return;
        }

        list.innerHTML = data.data
            .map(
                (todo) => `
                    <div class="todo-item ${
                        editingId === todo.id ? "edit-mode" : ""
                    }" id="todo-${todo.id}">
                        ${
                            editingId === todo.id
                                ? `
                            <div class="edit-inputs">
                                <input type="text" id="edit-name-${
                                    todo.id
                                }" value="${todo.name}" />
                                <input type="text" id="edit-desc-${
                                    todo.id
                                }" value="${
                                      todo.description || ""
                                  }" placeholder="Mô tả..." />
                            </div>
                            <div class="todo-actions">
                                <button class="btn-save" onclick="saveTodo(${
                                    todo.id
                                }, 'put')">
                                    💾 PUT
                                </button>
                                <button class="btn-save" onclick="saveTodo(${
                                    todo.id
                                }, 'patch')">
                                    ✏️ PATCH
                                </button>
                                <button class="btn-cancel" onclick="cancelEdit()">❌</button>
                            </div>
                        `
                                : `
                            <div class="todo-content">
                                <div class="todo-name">${todo.name}</div>
                                ${
                                    todo.description
                                        ? `<div class="todo-desc">${todo.description}</div>`
                                        : ""
                                }
                            </div>
                            <div class="todo-actions">
                                <button class="btn-edit" onclick="editTodo(${
                                    todo.id
                                })">
                                    ✏️ Sửa
                                </button>
                                <button class="btn-delete" onclick="deleteTodo(${
                                    todo.id
                                })">
                                    🗑️ Xóa <span class="method-badge badge-delete">DELETE</span>
                                </button>
                            </div>
                        `
                        }
                    </div>
                `
            )
            .join("");
    } catch (error) {
        document.getElementById("todoList").innerHTML =
            '<div class="empty-state"><h3>❌ Lỗi kết nối API</h3></div>';
    }
}

// POST: Thêm todo mới
async function addTodo() {
    const name = document.getElementById("todoName").value.trim();
    const description = document.getElementById("todoDesc").value.trim();

    if (!name) {
        alert("Vui lòng nhập tên công việc!");
        return;
    }

    try {
        const res = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, description }),
        });

        const data = await res.json();

        if (res.ok) {
            document.getElementById("todoName").value = "";
            document.getElementById("todoDesc").value = "";
            loadTodos();
        } else {
            alert("Lỗi: " + data.error);
        }
    } catch (error) {
        alert("Không thể kết nối API!");
    }
}

// Bật chế độ chỉnh sửa
function editTodo(id) {
    editingId = id;
    loadTodos();
}

// Hủy chỉnh sửa
function cancelEdit() {
    editingId = null;
    loadTodos();
}

// PUT/PATCH: Cập nhật todo
async function saveTodo(id, method) {
    const name = document.getElementById(`edit-name-${id}`).value.trim();
    const description = document.getElementById(`edit-desc-${id}`).value.trim();

    if (!name) {
        alert("Tên không được để trống!");
        return;
    }

    try {
        const body =
            method === "patch"
                ? { name } // PATCH: chỉ gửi name
                : { name, description }; // PUT: gửi tất cả

        const res = await fetch(`${API_URL}/${id}`, {
            method: method.toUpperCase(),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });

        const data = await res.json();

        if (res.ok) {
            editingId = null;
            loadTodos();
            alert(`✅ ${data.message}\n\nPhương thức: ${method.toUpperCase()}`);
        } else {
            alert("Lỗi: " + data.error);
        }
    } catch (error) {
        alert("Không thể kết nối API!");
    }
}

// DELETE: Xóa todo
async function deleteTodo(id) {
    if (!confirm("Bạn có chắc muốn xóa công việc này?")) return;

    try {
        const res = await fetch(`${API_URL}/${id}`, {
            method: "DELETE",
        });

        const data = await res.json();

        if (res.ok) {
            loadTodos();
        } else {
            alert("Lỗi: " + data.error);
        }
    } catch (error) {
        alert("Không thể kết nối API!");
    }
}

// Enter để thêm
document.addEventListener("DOMContentLoaded", () => {
    checkAPI();
    loadTodos();

    document.getElementById("todoName").addEventListener("keypress", (e) => {
        if (e.key === "Enter") addTodo();
    });

    document.getElementById("todoDesc").addEventListener("keypress", (e) => {
        if (e.key === "Enter") addTodo();
    });
});
