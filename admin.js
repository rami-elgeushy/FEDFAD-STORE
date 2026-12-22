/* =========================================
   FADFAD ADMIN - COMPLETE ADMIN SYSTEM
========================================= */

const supabaseClient = window.supabaseClient;

const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");

const loginForm = document.getElementById("login-form");
const loginButton = document.getElementById("login-button");
const loginMessage = document.getElementById("login-message");

const logoutButton = document.getElementById("logout-button");
const adminContent = document.getElementById("admin-content");

let editingImages = [];
let productsCache = [];

// =========================================
// HELPERS
// =========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}

function getImageUrl(path) {
    return supabaseClient.storage
        .from("product-images")
        .getPublicUrl(path).data.publicUrl;
}

function showAdminMessage(message) {
    adminContent.innerHTML = `<p>${escapeHTML(message)}</p>`;
}

// =========================================
// ADMIN PERMISSION
// =========================================

async function verifyAdmin(user) {

    if (!user) return false;

    const { data, error } = await supabaseClient
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        console.error(error);
        return false;
    }

    return !!data;
}

// =========================================
// DASHBOARD
// =========================================

async function showDashboard() {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    await loadDashboardStats();
}

function showLogin(message = "") {
    dashboardSection.hidden = true;
    loginSection.hidden = false;
    loginMessage.textContent = message;
}

async function loadDashboardStats() {

    const tables = [
        { name: "products", element: "products-count" },
        { name: "orders", element: "orders-count" },
        { name: "reviews", element: "reviews-count" }
    ];

    for (const item of tables) {

        const counter = document.getElementById(item.element);
        counter.textContent = "...";

        const { count, error } = await supabaseClient
            .from(item.name)
            .select("*", { count: "exact", head: true });

        counter.textContent = error ? "—" : (count ?? 0);
    }
}

// =========================================
// LOGIN
// =========================================

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "جاري تسجيل الدخول...";
    loginMessage.textContent = "";

    try {

        const { data, error } = await supabaseClient.auth
            .signInWithPassword({ email, password });

        if (error) throw error;

        const isAdmin = await verifyAdmin(data.user);

        if (!isAdmin) {
            await supabaseClient.auth.signOut();
            throw new Error("الحساب ده مش مسجل كمدير للمتجر.");
        }

        loginForm.reset();
        await showDashboard();

    } catch (error) {

        console.error(error);

        showLogin(
            error.message === "Invalid login credentials"
                ? "البريد الإلكتروني أو كلمة المرور غير صحيحة."
                : error.message
        );

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "تسجيل الدخول";
    }
});

// =========================================
// LOGOUT
// =========================================

logoutButton.addEventListener("click", async function() {
    logoutButton.disabled = true;

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("حصلت مشكلة أثناء تسجيل الخروج.");
        logoutButton.disabled = false;
        return;
    }

    showLogin("تم تسجيل الخروج بنجاح ❤️");
    logoutButton.disabled = false;
    logoutButton.textContent = "تسجيل الخروج";
});

// =========================================
// PRODUCTS - LOAD
// =========================================

async function loadAdminProducts() {

    showAdminMessage("جاري تحميل المنتجات...");

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        showAdminMessage("تعذر تحميل المنتجات. راجعي صلاحيات قاعدة البيانات.");
        return;
    }

    productsCache = data || [];

    renderAdminProducts();
    await loadDashboardStats();
}

// =========================================
// PRODUCTS - DISPLAY
// =========================================

function renderAdminProducts() {

    let html = `
        <div class="products-admin-header">
            <h2>إدارة المنتجات</h2>
            <button id="add-product-button">+ إضافة منتج جديد</button>
        </div>

        <div class="admin-products-list">
    `;

    if (productsCache.length === 0) {
        html += "<p>لا توجد منتجات حاليًا.</p>";
    }

    productsCache.forEach(product => {

        const images = product.images || [];

        html += `
            <div class="admin-product-card">

                <div class="admin-product-images">
                    ${images.map(path => `
                        <img
                            src="${escapeHTML(getImageUrl(path))}"
                            alt="${escapeHTML(product.name)}"
                        >
                    `).join("")}
                </div>

                <div class="admin-product-info">
                    <h3>${escapeHTML(product.name)}</h3>

                    <p>${Number(product.price).toLocaleString("en-US")} جنيه</p>

                    <p>المقاس: ${escapeHTML(product.size || "غير محدد")}</p>

                    <p>المخزون: ${product.stock ?? "غير محدد"}</p>

                    <span>
                        ${product.is_active ? "ظاهر في المتجر" : "مخفي من المتجر"}
                    </span>
                </div>

                <div class="admin-product-actions">

                    <button data-edit="${escapeHTML(product.id)}">
                        تعديل
                    </button>

                    <button data-toggle="${escapeHTML(product.id)}">
                        ${product.is_active ? "إخفاء" : "إظهار"}
                    </button>

                    <button data-delete="${escapeHTML(product.id)}">
                        حذف
                    </button>

                </div>

            </div>
        `;
    });

    html += "</div>";

    adminContent.innerHTML = html;

    document.getElementById("add-product-button")
        .addEventListener("click", () => showProductForm());

    adminContent.querySelectorAll("[data-edit]").forEach(button => {
        button.addEventListener("click", () => {
            showProductForm(button.dataset.edit);
        });
    });

    adminContent.querySelectorAll("[data-toggle]").forEach(button => {
        button.addEventListener("click", () => {
            toggleProduct(button.dataset.toggle);
        });
    });

    adminContent.querySelectorAll("[data-delete]").forEach(button => {
        button.addEventListener("click", () => {
            deleteProduct(button.dataset.delete);
        });
    });
}

// =========================================
// PRODUCT FORM
// =========================================

function showProductForm(productId = null) {

    const product = productId
        ? productsCache.find(item => String(item.id) === String(productId))
        : null;

    if (productId && !product) return;

    editingImages = product ? [...(product.images || [])] : [];
    adminContent.innerHTML = `
        <div class="product-form-container">

            <h2>${product ? "تعديل المنتج" : "إضافة منتج جديد"}</h2>

            <form id="product-form">

                <label>اسم المنتج</label>
                <input
                    type="text"
                    id="product-name"
                    value="${escapeHTML(product?.name || "")}"
                    required
                >

                <label>وصف المنتج</label>
                <textarea
                    id="product-description"
                    required
                >${escapeHTML(product?.description || "")}</textarea>

                <label>السعر بالجنيه</label>
                <input
                    type="number"
                    id="product-price"
                    min="0"
                    step="0.01"
                    value="${product?.price ?? ""}"
                    required
                >

                <label>المقاس</label>
                <input
                    type="text"
                    id="product-size"
                    value="${escapeHTML(product?.size || "One Size")}"
                >

                <label>الكمية المتاحة في المخزون</label>
                <input
                    type="number"
                    id="product-stock"
                    min="0"
                    value="${product?.stock ?? 0}"
                >

                <label>صور المنتج الحالية</label>

                <div id="current-product-images" class="current-product-images">
                    ${editingImages.map((path, index) => `
                        <div class="editable-image">
                            <img src="${escapeHTML(getImageUrl(path))}">
                            <button type="button" data-remove-image="${index}">
                                حذف الصورة
                            </button>
                        </div>
                    `).join("")}
                </div>

                <label>إضافة صور جديدة للموديل</label>

                <input
                    type="file"
                    id="product-images"
                    accept="image/jpeg,.jpg,.jpeg"
                    multiple
                >

                <p class="image-note">
                    يمكنك اختيار أكثر من صورة. الصور المسموح بها JPG أو JPEG،
                    وحجم الصورة الواحدة لا يتجاوز 5 ميجابايت.
                </p>

                <label class="active-option">
                    <input
                        type="checkbox"
                        id="product-active"
                        ${product ? (product.is_active ? "checked" : "") : "checked"}
                    >
                    إظهار المنتج في المتجر
                </label>

                <button type="submit" id="save-product-button">
                    حفظ المنتج
                </button>

                <button type="button" id="cancel-product-button">
                    رجوع للمنتجات
                </button>

                <p id="product-form-message"></p>

            </form>
        </div>
    `;

    document.querySelectorAll("[data-remove-image]").forEach(button => {

        button.addEventListener("click", function() {

            const index = Number(button.dataset.removeImage);

            editingImages.splice(index, 1);

            showProductForm(productId);
        });
    });

    document.getElementById("cancel-product-button")
        .addEventListener("click", renderAdminProducts);

    document.getElementById("product-form")
        .addEventListener("submit", event => {
            saveProduct(event, product);
        });
}

// =========================================
// UPLOAD PRODUCT IMAGES
// =========================================

async function uploadProductImages(files) {

    const uploadedNames = [];

    for (const file of files) {

        if (!["image/jpeg"].includes(file.type)) {
            throw new Error("ارفعي الصور بصيغة JPG أو JPEG فقط.");
        }
        if (file.size > 5 * 1024 * 1024) {
            throw new Error("حجم الصورة الواحدة لازم يكون أقل من 5 ميجابايت.");
        }

        const extension = file.name.toLowerCase().endsWith(".jpeg")
            ? "jpeg"
            : "jpg";

        const fileName = `${crypto.randomUUID()}.${extension}`;

        const { error } = await supabaseClient.storage
            .from("product-images")
            .upload(fileName, file, {
                contentType: "image/jpeg",
                upsert: false
            });

        if (error) {
            throw error;
        }

        uploadedNames.push(fileName);
    }

    return uploadedNames;
}

// =========================================
// SAVE PRODUCT
// =========================================

async function saveProduct(event, oldProduct) {

    event.preventDefault();

    const saveButton = document.getElementById("save-product-button");
    const message = document.getElementById("product-form-message");

    saveButton.disabled = true;
    saveButton.textContent = "جاري الحفظ...";
    message.textContent = "";

    let uploadedImages = [];

    try {

        const name = document.getElementById("product-name").value.trim();
        const description = document.getElementById("product-description").value.trim();
        const price = Number(document.getElementById("product-price").value);
        const size = document.getElementById("product-size").value.trim() || "One Size";
        const stock = Number(document.getElementById("product-stock").value);
        const isActive = document.getElementById("product-active").checked;

        const files = Array.from(
            document.getElementById("product-images").files
        );

        if (!name || !description || !Number.isFinite(price) || price < 0) {
            throw new Error("راجعي الاسم والوصف والسعر.");
        }

        if (!Number.isInteger(stock) || stock < 0) {
            throw new Error("الكمية لازم تكون رقمًا صحيحًا موجبًا أو صفرًا.");
        }

        uploadedImages = await uploadProductImages(files);

        const finalImages = [...editingImages, ...uploadedImages];

        if (finalImages.length === 0) {
            throw new Error("لازم تضيفي صورة واحدة على الأقل للمنتج.");
        }

        const productData = {
            name,
            description,
            price,
            images: finalImages,
            size,
            stock,
            is_active: isActive,
            updated_at: new Date().toISOString()
        };

        let result;

        if (oldProduct) {

            result = await supabaseClient
                .from("products")
                .update(productData)
                .eq("id", oldProduct.id);

        } else {

            result = await supabaseClient
                .from("products")
                .insert(productData);
        }

        if (result.error) {
            throw result.error;
        }

        // حذف الصور التي أزيلت من المنتج بعد نجاح تحديث قاعدة البيانات
        if (oldProduct) {

            const removedImages = (oldProduct.images || [])
                .filter(path => !finalImages.includes(path));

            if (removedImages.length > 0) {

                const { error: removeError } = await supabaseClient.storage
                    .from("product-images")
                    .remove(removedImages);

                if (removeError) {
                    console.error("Image cleanup error:", removeError);
                }
            }
        }

        alert(oldProduct
            ? "تم تعديل المنتج بنجاح ❤️"
            : "تمت إضافة المنتج بنجاح ❤️"
        );

        await loadAdminProducts();

    } catch (error) {

        console.error("Save product error:", error);

        // تنظيف الصور الجديدة إذا فشل حفظ المنتج
        if (uploadedImages.length > 0) {
            await supabaseClient.storage
                .from("product-images")
                .remove(uploadedImages);
        }

        message.textContent = error.message || "حصل خطأ أثناء حفظ المنتج.";
        saveButton.disabled = false;
        saveButton.textContent = "حفظ المنتج";
    }
}

// =========================================
// HIDE / SHOW PRODUCT
// =========================================

async function toggleProduct(productId) {

    const product = productsCache.find(
        item => String(item.id) === String(productId)
    );

    if (!product) return;

    const { error } = await supabaseClient
        .from("products")
        .update({
            is_active: !product.is_active,
            updated_at: new Date().toISOString()
        })
        .eq("id", productId);

    if (error) {
        console.error(error);
        alert("تعذر تغيير حالة المنتج.");
        return;
    }

    await loadAdminProducts();
}

// =========================================
// DELETE PRODUCT
// =========================================

async function deleteProduct(productId) {

    const product = productsCache.find(
        item => String(item.id) === String(productId)
    );

    if (!product) return;

    const confirmed = confirm(
        `هل أنتِ متأكدة من حذف "${product.name}" نهائيًا؟`
    );

    if (!confirmed) return;

    const { error } = await supabaseClient
        .from("products")
        .delete()
        .eq("id", productId);

    if (error) {
        console.error(error);
        alert("تعذر حذف المنتج. راجعي صلاحيات قاعدة البيانات.");
        return;
    }

    if (product.images?.length) {

        const { error: imageError } = await supabaseClient.storage
            .from("product-images")
            .remove(product.images);

        if (imageError) {
            console.error("Image deletion error:", imageError);
        }
    }

    alert("تم حذف المنتج ❤️");

    await loadAdminProducts();
}

// =========================================
// ORDERS - STATUS LABELS
// =========================================

const orderStatusLabels = {
    pending: "تم استلام الطلب",
    confirmed: "تم تأكيد الطلب",
    preparing: "جاري التجهيز",
    out_for_delivery: "خرج للتوصيل",
    delivered: "تم التسليم",
    cancelled: "تم إلغاء الطلب"
};

const editableOrderStatuses = [
    { value: "confirmed", label: "تم تأكيد الطلب" },
    { value: "preparing", label: "جاري التجهيز" },
    { value: "out_for_delivery", label: "خرج للتوصيل" },
    { value: "delivered", label: "تم التسليم" },
    { value: "cancelled", label: "تم إلغاء الطلب" }
];

// =========================================
// ORDERS - LOAD
// =========================================

async function loadAdminOrders() {

    showAdminMessage("جاري تحميل الطلبات...");

    const { data: orders, error } = await supabaseClient
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Load orders error:", error);
        showAdminMessage("تعذر تحميل الطلبات. راجعي صلاحيات قاعدة البيانات.");
        return;
    }

    if (!orders || orders.length === 0) {
        adminContent.innerHTML = `
            <div class="orders-admin-header">
                <h2>متابعة الطلبات</h2>
            </div>
            <p>لسه مفيش طلبات في المتجر ❤️</p>
        `;
        return;
    }

    const orderIds = orders.map(order => order.id);

    const { data: allItems, error: itemsError } = await supabaseClient
        .from("order_items")
        .select("*")
        .in("order_id", orderIds);

    if (itemsError) {
        console.error("Load order items error:", itemsError);
        showAdminMessage("تعذر تحميل تفاصيل المنتجات داخل الطلبات.");
        return;
    }

    renderAdminOrders(orders, allItems || []);
}

// =========================================
// ORDERS - DISPLAY
// =========================================

function renderAdminOrders(orders, allItems) {

    let html = `
        <div class="orders-admin-header">
            <h2>متابعة الطلبات</h2>
            <button id="refresh-orders-button">تحديث الطلبات</button>
        </div>

        <div class="admin-orders-list">
    `;

    orders.forEach(order => {

        const items = allItems.filter(
            item => String(item.order_id) === String(order.id)
        );

        const currentStatus = order.status || "pending";

        const statusLabel =
            orderStatusLabels[currentStatus] || currentStatus;

        const orderDate = order.created_at
            ? new Date(order.created_at).toLocaleString("ar-EG")
            : "غير محدد";

        const canRetryEmail =
            order.last_notified_status !== currentStatus;

        html += `
            <div class="admin-order-card">

                <div class="admin-order-header">
                    <div>
                        <h3>طلب جديد</h3>
                        <p class="order-number">
                            رقم الطلب: ${escapeHTML(order.id)}
                        </p>
                    </div>

                    <span class="order-status">
                        ${escapeHTML(statusLabel)}
                    </span>
                </div>

                <div class="admin-order-details">

                    <p>
                        <strong>اسم العميلة:</strong>
                        ${escapeHTML(order.customer_name)}
                    </p>

                    <p>
                        <strong>رقم الموبايل:</strong>
                        ${escapeHTML(order.phone)}
                    </p>

                    <p>
                        <strong>البريد الإلكتروني:</strong>
                        ${escapeHTML(order.customer_email || "غير مسجل")}
                    </p>

                    <p>
                        <strong>العنوان:</strong>
                        ${escapeHTML(order.address)}
                    </p>

                    <p>
                        <strong>تاريخ الطلب:</strong>
                        ${escapeHTML(orderDate)}
                    </p>

                    <p>
                        <strong>ملاحظات:</strong>
                        ${escapeHTML(order.notes || "لا توجد ملاحظات")}
                    </p>

                </div>

                <div class="admin-order-items">

                    <h4>المنتجات المطلوبة</h4>

                    ${
                        items.length
                        ? items.map(item => `
                            <div class="admin-order-item">
                                <span>
                                    ${escapeHTML(item.product_name)}
                                    × ${Number(item.quantity)}
                                </span>

                                <strong>
                                    ${(Number(item.unit_price) * Number(item.quantity)).toLocaleString("en-US")}
                                    جنيه
                                </strong>
                            </div>
                        `).join("")
                        : "<p>لا توجد تفاصيل للمنتجات.</p>"
                    }

                </div>

                <div class="admin-order-total">
                    الإجمالي:
                    ${Number(order.total).toLocaleString("en-US")}
                    جنيه
                </div>

                <div class="order-status-control">

                    <label>تحديث حالة الطلب</label>

                    <select
                        class="order-status-select"
                        data-order-select="${escapeHTML(order.id)}"
                    >

                        <option
                            value="pending"
                            ${currentStatus === "pending" ? "selected" : ""}
                        >
                            تم استلام الطلب
                        </option>

                        ${editableOrderStatuses.map(status => `
                            <option
                                value="${status.value}"
                                ${currentStatus === status.value ? "selected" : ""}
                            >
                                ${status.label}
                            </option>
                        `).join("")}

                        ${
                            !orderStatusLabels[currentStatus]
                            ? `
                                <option value="${escapeHTML(currentStatus)}" selected>
                                    ${escapeHTML(currentStatus)}
                                </option>
                            `
                            : ""
                        }

                    </select>

                    <button
                        class="update-order-status-button"
                        data-order-update="${escapeHTML(order.id)}"
                        ${!canRetryEmail ? "disabled" : ""}
                    >
                        ${canRetryEmail ? "حفظ الحالة وإرسال الإيميل" : "تم إرسال إشعار هذه الحالة"}
                    </button>

                    ${
                        order.status_email_sent_at
                        ? `
                            <p class="order-email-note">
                                آخر إشعار حالة ناجح:
                                ${escapeHTML(new Date(order.status_email_sent_at).toLocaleString("ar-EG"))}
                            </p>
                        `
                        : ""
                    }

                </div>

            </div>
        `;
    });

    html += "</div>";

    adminContent.innerHTML = html;

    document.getElementById("refresh-orders-button")
        .addEventListener("click", loadAdminOrders);

    adminContent.querySelectorAll(".order-status-select")
        .forEach(select => {

            select.addEventListener("change", function() {

                const orderId = this.dataset.orderSelect;

                const order = orders.find(
                    item => String(item.id) === String(orderId)
                );

                const button = adminContent.querySelector(
                    `[data-order-update="${CSS.escape(orderId)}"]`
                );

                if (!button || !order) return;

                const sameStatusAlreadyNotified =
                    this.value === (order.status || "pending") &&
                    order.last_notified_status === this.value;

                button.disabled = sameStatusAlreadyNotified;

                button.textContent = sameStatusAlreadyNotified
                    ? "تم إرسال إشعار هذه الحالة"
                    : "حفظ الحالة وإرسال الإيميل";
            });
        });

    adminContent.querySelectorAll("[data-order-update]")
        .forEach(button => {

            button.addEventListener("click", function() {

                const orderId = this.dataset.orderUpdate;

                const select = adminContent.querySelector(
                    `[data-order-select="${CSS.escape(orderId)}"]`
                );

                if (!select) return;

                updateOrderStatus(orderId, select.value, this);
            });
        });
}

// =========================================
// ORDERS - UPDATE STATUS AND SEND EMAIL
// =========================================

async function updateOrderStatus(orderId, status, button) {

    const statusLabel = orderStatusLabels[status];

    if (!statusLabel) {
        alert("حالة الطلب غير صحيحة.");
        return;
    }

    const confirmed = confirm(
        `هل تريدين تغيير حالة الطلب إلى "${statusLabel}" وإرسال إيميل للعميلة؟`
    );

    if (!confirmed) return;

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "جاري تحديث الطلب وإرسال الإيميل...";

    try {

        const { data, error } = await supabaseClient.functions.invoke(
            "admin-order-status",
            {
                body: {
                    order_id: orderId,
                    status: status
                }
            }
        );

        if (error) {
            console.error("Order status function error:", error);
            throw new Error(
                error.message || "تعذر الاتصال بخدمة تحديث الطلب."
            );
        }

        if (!data || !data.success) {

            if (data?.status_updated) {
                alert(
                    "تم تحديث حالة الطلب، لكن الإيميل لم يُرسل. يمكنك إعادة المحاولة."
                );
                await loadAdminOrders();
                return;
            }

            throw new Error(
                data?.error || "حصل خطأ أثناء تحديث الطلب."
            );
        }

        if (data.already_sent) {
            alert("إيميل هذه الحالة تم إرساله بالفعل ❤️");
        } else {
            alert("تم تحديث حالة الطلب وإرسال الإيميل للعميلة بنجاح ❤️");
        }

        await loadAdminOrders();

    } catch (error) {

        console.error("Update order status error:", error);

        alert(error.message || "حصل خطأ أثناء تحديث حالة الطلب.");

        button.disabled = false;
        button.textContent = originalText;
    }
}

// =========================================
// OTHER DASHBOARD BUTTONS
// =========================================

document.getElementById("manage-products")
    .addEventListener("click", loadAdminProducts);

document.getElementById("manage-orders")
    .addEventListener("click", loadAdminOrders);

document.getElementById("manage-reviews")
    .addEventListener("click", () => {
        showAdminMessage("قسم التقييمات سيتم ربطه في المرحلة القادمة.");
    });

document.getElementById("manage-stock")
    .addEventListener("click", () => {
        showAdminMessage("المخزون حاليًا يتم تعديله من داخل بيانات كل منتج.");
    });

// =========================================
// CHECK EXISTING SESSION
// =========================================

async function checkExistingSession() {

    showLogin();

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        console.error(error);
        return;
    }

    const user = data.session?.user;

    if (!user) return;

    const isAdmin = await verifyAdmin(user);

    if (isAdmin) {
        await showDashboard();
    } else {
        await supabaseClient.auth.signOut();
        showLogin("الحساب ده مش مسجل كمدير للمتجر.");
    }
}

// =========================================
// INITIALIZE
// =========================================

if (!supabaseClient) {

    showLogin("تعذر الاتصال بقاعدة البيانات.");

} else {

    checkExistingSession();
}
// =========================================
// SHIPPING MANAGEMENT
// =========================================

async function loadAdminShipping() {
    const content = document.getElementById("admin-content");

    content.innerHTML = `
        <div class="admin-section">
            <h2>إدارة الشحن 🚚</h2>
            <p>حددي سعر الشحن لكل محافظة، واحفظي التعديلات.</p>
            <div id="shipping-list">جاري تحميل المحافظات...</div>
        </div>
    `;

    const { data, error } = await supabaseClient
        .from("shipping_rates")
        .select("*")
        .order("governorate");

    if (error) {
        document.getElementById("shipping-list").innerHTML =
            "حدث خطأ أثناء تحميل أسعار الشحن: " + error.message;
        return;
    }

    renderShippingRates(data || []);
}

function renderShippingRates(rates) {
    const list = document.getElementById("shipping-list");

    if (!rates.length) {
        list.innerHTML = "لا توجد محافظات.";
        return;
    }

    list.innerHTML = rates.map(rate => `
        <div class="shipping-admin-card"
             style="display:flex; flex-wrap:wrap; align-items:center; gap:12px; padding:15px; margin:12px 0; background:#F8F5EE; border:1px solid #E9DFC9; border-radius:12px;">

            <strong style="min-width:110px;">
                ${rate.governorate}
            </strong>

            <input
                type="number"
                min="0"
                step="0.01"
                value="${rate.shipping_price}"
                id="shipping-price-${rate.governorate}"
                placeholder="سعر الشحن"
                style="width:130px; padding:10px; border:1px solid #ccc; border-radius:8px;"
            >

            <label style="display:flex; align-items:center; gap:6px;">
                <input
                    type="checkbox"
                    id="shipping-active-${rate.governorate}"
                    ${rate.is_active ? "checked" : ""}
                >
                تفعيل الشحن
            </label>

            <button
                onclick="saveShippingRate('${rate.governorate}')"
                style="padding:10px 18px; background:#414B3B; color:white; border:0; border-radius:8px; cursor:pointer;"
            >
                حفظ
            </button>
        </div>
    `).join("");
}

async function saveShippingRate(governorate) {
    const priceInput = document.getElementById(
        `shipping-price-${governorate}`
    );

    const activeInput = document.getElementById(
        `shipping-active-${governorate}`
    );

    const price = Number(priceInput.value);

    if (
        priceInput.value.trim() === "" ||
        !Number.isFinite(price) ||
        price < 0
    ) {
        alert("من فضلك أدخلي سعر شحن صحيح.");
        return;
    }

    const { error } = await supabaseClient
        .from("shipping_rates")
        .update({
            shipping_price: price,
            is_active: activeInput.checked,
            updated_at: new Date().toISOString()
        })
        .eq("governorate", governorate);

    if (error) {
        alert("حصل خطأ أثناء حفظ السعر: " + error.message);
        return;
    }

    alert("تم حفظ سعر شحن " + governorate + " بنجاح ❤️");
}

// زر إدارة الشحن
document.getElementById("manage-shipping").addEventListener(
    "click",
    loadAdminShipping
);
// =========================================
// STORE SETTINGS
// =========================================

async function loadStoreSettings() {
    const { data, error } = await supabaseClient
        .from("store_settings")
        .select("*")
        .eq("id", 1)
        .single();

    if (error) {
        console.error("Settings error:", error);
        alert("حصل خطأ أثناء تحميل إعدادات المتجر");
        return;
    }

    document.getElementById("admin-content").innerHTML = `
        <div class="admin-section">
            <h2>إعدادات المتجر ⚙️</h2>
            <p>من هنا تقدري تغيري رقم واتساب المتجر في أي وقت.</p>

            <label for="store-whatsapp">رقم واتساب المتجر</label>

            <input
                type="tel"
                id="store-whatsapp"
                value="${data.whatsapp_number || ""}"
                placeholder="201xxxxxxxxx"
                dir="ltr"
            >

            <button id="save-store-settings">
                حفظ الإعدادات
            </button>
        </div>
    `;

    document.getElementById("save-store-settings")
        .addEventListener("click", saveStoreSettings);
}

async function saveStoreSettings() {
    const number = document
        .getElementById("store-whatsapp")
        .value.trim();

    if (!/^[0-9]{10,15}$/.test(number)) {
        alert("اكتبي رقم واتساب صحيح بكود الدولة، من غير + أو مسافات");
        return;
    }

    const { error } = await supabaseClient
        .from("store_settings")
        .update({
            whatsapp_number: number,
            updated_at: new Date().toISOString()
        })
        .eq("id", 1);

    if (error) {
        console.error(error);
        alert("حصل خطأ أثناء حفظ الرقم");
        return;
    }

    alert("تم حفظ رقم واتساب بنجاح ❤️");
}

// Open settings
document.getElementById("manage-settings")
    ?.addEventListener("click", loadStoreSettings);