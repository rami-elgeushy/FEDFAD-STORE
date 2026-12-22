/* =========================================
   FADFAD STORE - SUPABASE CONNECTED
========================================= */

let WHATSAPP_NUMBER = "201114035415";

const supabaseClient = window.supabaseClient;

// Load WhatsApp number from store settings
async function loadStoreWhatsAppNumber() {
    const { data, error } = await supabaseClient
        .from("store_settings")
        .select("whatsapp_number")
        .eq("id", 1)
        .single();

    if (error) {
        console.error("Could not load WhatsApp number:", error);
        return;
    }

    if (data && data.whatsapp_number) {
        WHATSAPP_NUMBER = data.whatsapp_number;
    }
}

const storeWhatsAppReady = loadStoreWhatsAppNumber();

// =========================================
// PRODUCTS
// =========================================

let products = [];

function getProductImageUrl(path) {
    if (!path) return "";

    // لو الصورة بالفعل رابط كامل
    if (path.startsWith("http")) {
        return path;
    }

    const { data } = supabaseClient
        .storage
        .from("product-images")
        .getPublicUrl(path);

    return data.publicUrl;
}

// تحميل المنتجات من Supabase
async function loadProducts() {

    if (!supabaseClient) {
        console.error("Supabase client غير متصل");
        return;
    }

    try {

        const { data, error } = await supabaseClient
            .from("products")
            .select("*")
            .eq("is_active", true);

        if (error) {
            throw error;
        }

        products = data.map(product => {

            const imagePaths = Array.isArray(product.images)
                ? product.images
                : [];

            const imageUrls = imagePaths.map(path =>
                getProductImageUrl(path)
            );

            return {
                ...product,
                images: imageUrls,
                image: imageUrls[0] || "",
                size: product.size || "One Size"
            };

        });

        displayProducts();
        console.log("تم تحميل المنتجات من Supabase:", products);

    } catch (error) {

        console.error("حدث خطأ أثناء تحميل المنتجات:", error);

        if (productsContainer) {
            productsContainer.innerHTML =
                "<p>حصلت مشكلة في تحميل المنتجات. حاولي تحديث الصفحة.</p>";
        }

    }

}

// =========================================
// WELCOME SCREEN
// =========================================

const welcomeScreen = document.getElementById("welcome-screen");
const mainSite = document.getElementById("main-site");
const heartsContainer = document.getElementById("hearts-container");

function createHearts() {

    if (!heartsContainer) return;

    let count = 0;

    const heartInterval = setInterval(() => {

        const heart = document.createElement("span");

        heart.className = "floating-heart";
        heart.textContent = Math.random() > 0.5 ? "♥" : "♡";
        heart.style.left = Math.random() * 100 + "%";
        heart.style.fontSize = (18 + Math.random() * 25) + "px";

        heartsContainer.appendChild(heart);

        setTimeout(() => heart.remove(), 3000);

        count++;

        if (count >= 35) {
            clearInterval(heartInterval);
        }

    }, 110);

}

function startWelcomeScreen() {

    createHearts();

    setTimeout(() => {

        if (welcomeScreen) {
            welcomeScreen.classList.add("hide");
        }

        if (mainSite) {
            mainSite.classList.add("show");
        }

    }, 4500);

    setTimeout(() => {

        if (heartsContainer) {
            heartsContainer.innerHTML = "";
        }

    }, 7500);

}

window.addEventListener("load", startWelcomeScreen);

// =========================================
// PRODUCT GALLERY STYLES
// =========================================

const galleryStyles = document.createElement("style");

galleryStyles.textContent = `
    .product-gallery {
        position: relative;
        width: 100%;
        overflow: hidden;
        border-radius: 14px;
    }

    .product-gallery .product-image {
        display: block;
        width: 100%;
        height: auto;
        aspect-ratio: 4 / 5;
        object-fit: cover;
        transition: opacity 0.25s ease;
    }

    .gallery-arrow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 36px;
        height: 36px;
        border: none;
        border-radius: 50%;
        background: rgba(65, 75, 59, 0.85);
        color: white;
        font-size: 23px;
        cursor: pointer;
        z-index: 2;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .gallery-arrow:hover {
        background: #68745A;
    }

    .gallery-prev {
        right: 10px;
    }

    .gallery-next {
        left: 10px;
    }

    .gallery-dots {
        display: flex;
        justify-content: center;
        gap: 8px;
        padding: 12px 0;
    }

    .gallery-dot {
        width: 9px;
        height: 9px;
        border: none;
        border-radius: 50%;
        background: #C8C5B5;
        cursor: pointer;
        padding: 0;
    }

    .gallery-dot.active {
        background: #414B3B;
        transform: scale(1.3);
    }
`;

document.head.appendChild(galleryStyles);

// =========================================
// DISPLAY PRODUCTS
// =========================================

const productsContainer =
    document.getElementById("products-container");

function displayProducts() {

    if (!productsContainer) {
        console.error("لم يتم العثور على products-container");
        return;
    }

    productsContainer.innerHTML = "";

    if (products.length === 0) {
        productsContainer.innerHTML =
            "<p>لا توجد منتجات متاحة حاليًا.</p>";
        return;
    }

    products.forEach(product => {

        const card = document.createElement("article");
        card.className = "product-card";

        // معرض الصور
        const gallery = document.createElement("div");
        gallery.className = "product-gallery";

        const image = document.createElement("img");

        image.src = product.image;
        image.alt = product.name;
        image.className = "product-image";

        image.onerror = function () {

            this.onerror = null;
            this.alt = "الصورة غير متاحة";

            this.src =
                "data:image/svg+xml;charset=UTF-8," +
                encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="440">' +
                    '<rect width="100%" height="100%" fill="#E9DFC9"/>' +
                    '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" fill="#414B3B" font-size="24">FADFAD</text>' +
                    '</svg>'
                );

        };

        gallery.appendChild(image);

        // معرض الصور للمنتجات متعددة الصور
        if (product.images && product.images.length > 1) {

            let currentImage = 0;

            const dotsContainer = document.createElement("div");
            dotsContainer.className = "gallery-dots";

            const prevButton = document.createElement("button");
            prevButton.className = "gallery-arrow gallery-prev";
            prevButton.textContent = "›";
            prevButton.type = "button";
            prevButton.setAttribute("aria-label", "الصورة السابقة");

            const nextButton = document.createElement("button");
            nextButton.className = "gallery-arrow gallery-next";
            nextButton.textContent = "‹";
            nextButton.type = "button";
            nextButton.setAttribute("aria-label", "الصورة التالية");

            function changeImage(index) {

                currentImage =
                    (index + product.images.length) %
                    product.images.length;

                image.style.opacity = "0";

                setTimeout(() => {

                    image.src = product.images[currentImage];
                    image.alt =
                        product.name + " - صورة " + (currentImage + 1);

                    image.style.opacity = "1";

                }, 150);

                const dots =
                    dotsContainer.querySelectorAll(".gallery-dot");

                dots.forEach((dot, i) => {
                    dot.classList.toggle(
                        "active",
                        i === currentImage
                    );

                });

            }

            product.images.forEach((src, index) => {

                const dot = document.createElement("button");

                dot.className = "gallery-dot";
                dot.type = "button";

                dot.setAttribute(
                    "aria-label",
                    "عرض الصورة " + (index + 1)
                );

                if (index === 0) {
                    dot.classList.add("active");
                }

                dot.addEventListener("click", () => {
                    changeImage(index);
                });

                dotsContainer.appendChild(dot);

            });

            prevButton.addEventListener("click", () => {
                changeImage(currentImage - 1);
            });

            nextButton.addEventListener("click", () => {
                changeImage(currentImage + 1);
            });

            gallery.appendChild(prevButton);
            gallery.appendChild(nextButton);

            card.appendChild(gallery);
            card.appendChild(dotsContainer);

        } else {

            card.appendChild(gallery);

        }

        // بيانات المنتج
        const title = document.createElement("h3");
        title.textContent = product.name;

        const description = document.createElement("p");
        description.className = "product-description";
        description.textContent = product.description || "";

        const price = document.createElement("p");
        price.className = "product-price";
        price.textContent = product.price + " جنيه";

        const size = document.createElement("p");
        size.className = "product-size";
        size.textContent = "المقاس: " + product.size;

        // أزرار الطلب
        const actions = document.createElement("div");
        actions.className = "product-actions";

        const addButton = document.createElement("button");
        addButton.textContent = "أضيفي للسلة";

        addButton.addEventListener("click", () => {
            addToCart(product.id);
        });

        const whatsappButton = document.createElement("button");
        whatsappButton.textContent = "اطلبي واتساب";
        whatsappButton.className = "whatsapp-order";

        whatsappButton.addEventListener("click", () => {
            orderProduct(product.id);
        });

        actions.appendChild(addButton);
        actions.appendChild(whatsappButton);

        card.appendChild(title);
        card.appendChild(description);
        card.appendChild(price);
        card.appendChild(size);
        card.appendChild(actions);

        productsContainer.appendChild(card);

    });

}

// =========================================
// CART
// =========================================

let cart = [];

function addToCart(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;

    const stock = Number(product.stock) || 0;

    if (stock <= 0) {
        alert("عذرًا، المنتج نفد من المخزون حاليًا ❤️");
        return;
    }

    const existingItem = cart.find(
        item => item.id === productId
    );

    const currentQuantity = existingItem
        ? existingItem.quantity
        : 0;

    if (currentQuantity >= stock) {
        alert("عذرًا، الكمية المتاحة من هذا المنتج هي " + stock + " فقط ❤️");
        return;
    }

    if (existingItem) {

        existingItem.quantity++;

    } else {

        cart.push({
            ...product,
            quantity: 1
        });

    }

    updateCart();

    

}

function removeFromCart(productId) {

    cart = cart.filter(
        item => item.id !== productId
    );

    updateCart();

}

function updateCart() {

    const cartCount = document.getElementById("cart-count");
    const cartItems = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");

    const totalQuantity = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    if (cartCount) {
        cartCount.textContent = totalQuantity;
    }

    if (cartItems) {

        cartItems.innerHTML = "";

        if (cart.length === 0) {
            cartItems.textContent = "سلتك لسه فاضية ❤️";
        }

        cart.forEach(item => {
            const row = document.createElement("div");
            row.className = "cart-item";

            const details = document.createElement("div");

            const name = document.createElement("strong");
            name.textContent = item.name;

            const info = document.createElement("p");
            info.textContent =
                item.price + " جنيه × " + item.quantity;

            details.appendChild(name);
            details.appendChild(info);

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "حذف";

            deleteButton.addEventListener("click", () => {
                removeFromCart(item.id);
            });

            row.appendChild(details);
            row.appendChild(deleteButton);

            cartItems.appendChild(row);

        });

    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    if (cartTotal) {
        cartTotal.textContent = "الإجمالي: " + total + " جنيه";
    }

}

// =========================================
// CART OPEN AND CLOSE
// =========================================

const cartButton = document.getElementById("cart-button");
const cartModal = document.getElementById("cart-modal");
const closeCart = document.getElementById("close-cart");

if (cartButton && cartModal) {

    cartButton.addEventListener("click", () => {
        cartModal.classList.add("active");
    });

}

if (closeCart && cartModal) {

    closeCart.addEventListener("click", () => {
        cartModal.classList.remove("active");
    });

}

if (cartModal) {

    cartModal.addEventListener("click", event => {

        if (event.target === cartModal) {
            cartModal.classList.remove("active");
        }

    });

}

// =========================================
// WHATSAPP
// =========================================

function openWhatsApp(message) {

    // فتح نافذة مباشرة حتى لا يمنعها المتصفح
    const whatsappWindow = window.open("about:blank", "_blank");

    // انتظار تحميل رقم الواتساب من إعدادات المتجر
    storeWhatsAppReady.then(() => {

        const url =
            "https://wa.me/" +
            WHATSAPP_NUMBER +
            "?text=" +
            encodeURIComponent(message);

        if (whatsappWindow) {
            whatsappWindow.location.href = url;
        } else {
            alert("من فضلك اسمحي بفتح النوافذ المنبثقة للانتقال إلى واتساب.");
        }

    });

}

function orderProduct(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;

    const message = `مرحبًا فِضْفَاضْ ❤️

أرغب في طلب المنتج التالي:

المنتج: ${product.name}
السعر: ${product.price} جنيه
المقاس: ${product.size}

من فضلكم أريد معرفة تفاصيل الطلب.`;

    openWhatsApp(message);

}

// رابط التواصل
const contactWhatsapp = document.getElementById("contact-whatsapp");

if (contactWhatsapp) {

    contactWhatsapp.href = "#";

    storeWhatsAppReady.then(() => {

        contactWhatsapp.href =
            "https://wa.me/" + WHATSAPP_NUMBER;

    });

}
// =========================================
// CHECKOUT - SUPABASE ORDERS + SHIPPING
// =========================================

const checkoutButton =
    document.getElementById("checkout-button");

const checkoutForm =
    document.getElementById("checkout-form");

const governorateSelect =
    document.getElementById("customer-governorate");

const shippingSummary =
    document.getElementById("shipping-summary");

const shippingPriceElement =
    document.getElementById("checkout-shipping-price");

const productsTotalElement =
    document.getElementById("checkout-products-total");

const finalTotalElement =
    document.getElementById("checkout-final-total");

let checkoutShippingRates = [];

// حساب إجمالي المنتجات
function getCheckoutProductsTotal() {
    return cart.reduce((total, item) => {
        return total + (Number(item.price) * Number(item.quantity));
    }, 0);
}

// تحديث ملخص الشحن والإجمالي
function updateCheckoutShippingSummary() {
    if (!governorateSelect || !shippingSummary) return;

    const selectedGovernorate = governorateSelect.value;

    const selectedRate = checkoutShippingRates.find(
        rate => rate.governorate === selectedGovernorate
    );

    if (!selectedRate) {
        shippingSummary.hidden = true;
        return;
    }

    const productsTotal = getCheckoutProductsTotal();
    const shippingCost = Number(selectedRate.shipping_price);
    const finalTotal = productsTotal + shippingCost;

    productsTotalElement.textContent =
        productsTotal + " جنيه";

    shippingPriceElement.textContent =
        shippingCost + " جنيه";

    finalTotalElement.textContent =
        finalTotal + " جنيه";

    shippingSummary.hidden = false;
}

// تحميل المحافظات وأسعار الشحن
async function loadCheckoutShippingRates() {
    if (!governorateSelect) return;

    governorateSelect.disabled = true;

    const { data, error } = await supabaseClient
        .from("shipping_rates")
        .select("governorate, shipping_price")
        .eq("is_active", true)
        .order("governorate");

    if (error) {
        console.error("Shipping rates error:", error);

        governorateSelect.innerHTML =
            '<option value="">تعذر تحميل المحافظات</option>';

        return;
    }

    checkoutShippingRates = data || [];

    governorateSelect.innerHTML =
        '<option value="">اختاري المحافظة</option>';

    checkoutShippingRates.forEach(rate => {
        const option = document.createElement("option");

        option.value = rate.governorate;
        option.textContent = rate.governorate;

        governorateSelect.appendChild(option);
    });

    governorateSelect.disabled = false;

    updateCheckoutShippingSummary();
}

// تحميل أسعار الشحن عند فتح الصفحة
loadCheckoutShippingRates();

// عند اختيار المحافظة
if (governorateSelect) {
    governorateSelect.addEventListener(
        "change",
        updateCheckoutShippingSummary
    );
}

// إظهار نموذج بيانات العميلة
if (checkoutButton && checkoutForm) {

    checkoutButton.addEventListener("click", () => {

        if (cart.length === 0) {
            alert("سلتك فارغة، اختاري منتجات الأول ❤️");
            return;
        }

        checkoutForm.hidden = false;
        checkoutButton.hidden = true;

        updateCheckoutShippingSummary();
    });

}

// تسجيل الطلب
if (checkoutForm) {

    checkoutForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (cart.length === 0) {
            alert("سلتك فارغة، اختاري منتجات الأول ❤️");
            return;
        }

        const orderMethod =
            event.submitter?.value || "website";

        const customerName =
            document.getElementById("customer-name").value.trim();

        const customerPhone =
            document.getElementById("customer-phone").value.trim();

        const customerEmail =
            document.getElementById("customer-email").value.trim();

        const customerAddress =
            document.getElementById("customer-address").value.trim();

        const customerNotes =
            document.getElementById("customer-notes").value.trim();

        const customerGovernorate =
            governorateSelect.value;

        if (
            !customerName ||
            !customerPhone ||
            !customerEmail ||
            !customerAddress ||
            !customerGovernorate
        ) {
            alert("من فضلك كمّلي بيانات التوصيل واختاري المحافظة ❤️");
            return;
        }

        const selectedRate = checkoutShippingRates.find(
            rate => rate.governorate === customerGovernorate
        );

        if (!selectedRate) {
            alert("الشحن غير متاح للمحافظة المختارة حاليًا.");
            return;
        }

        // فتح نافذة واتساب عند اختيار واتساب
        let whatsappWindow = null;

        if (orderMethod === "whatsapp") {
            whatsappWindow = window.open("about:blank", "_blank");
        }

        const submitButtons =
            checkoutForm.querySelectorAll('button[type="submit"]');

        submitButtons.forEach(button => {
            button.disabled = true;
        });

        const selectedButton = event.submitter;

        if (selectedButton) {
            selectedButton.textContent = "جاري تأكيد الطلب...";
        }

        try {

            // تجهيز المنتجات
            const orderItems = cart.map(item => ({
                product_id: item.id,
                quantity: item.quantity
            }));

            // تسجيل الطلب وحساب الشحن وخصم المخزون
            const { data, error } = await supabaseClient.rpc(
                "create_customer_order_with_email",
                {
                    p_customer_name: customerName,
                    p_customer_email: customerEmail,
                    p_phone: customerPhone,
                    p_address: customerAddress,
                    p_notes: customerNotes || null,
                    p_items: orderItems,
                    p_governorate: customerGovernorate
                }
            );

            if (error) {
                throw error;
            }

            if (!data || !data.success) {
                throw new Error("لم يتم تأكيد الطلب.");
            }

            const shippingCost = Number(data.shipping_cost);
            const productsTotal = Number(data.products_total);
            const finalTotal = Number(data.total);

            // إرسال إيميلات تأكيد الطلب وإشعار المتجر
            const { data: emailData, error: emailError } =
                await supabaseClient.functions.invoke(
                    "clever-handler",
                    {
                        body: {
                            order_id: data.order_id,
                            email_notification_token:
                                data.email_notification_token
                        }
                    }
                );

            if (emailError) {
                console.error("Email function error:", emailError);

                alert(
                    "تم تسجيل طلبك بنجاح، لكن تعذر إرسال الإيميلات حاليًا. ❤️"
                );

            } else if (!emailData || !emailData.success) {

                console.error("Email response:", emailData);

                alert(
                    "تم تسجيل طلبك بنجاح، لكن لم يتم تأكيد إرسال الإيميلات."
                );
            }

            // تجهيز رسالة واتساب
            if (orderMethod === "whatsapp") {

                let message =
                    "مرحبًا فِضْفَاضْ ❤️\n\n" +
                    "تم تسجيل طلبي بنجاح.\n" +
                    "رقم الطلب: " + data.order_id + "\n\n" +
                    "بيانات العميلة:\n" +
                    "الاسم: " + customerName + "\n" +
                    "الموبايل: " + customerPhone + "\n" +
                    "الإيميل: " + customerEmail + "\n" +
                    "المحافظة: " + customerGovernorate + "\n" +
                    "العنوان: " + customerAddress + "\n";

                if (customerNotes) {
                    message +=
                        "ملاحظات: " + customerNotes + "\n";
                }

                message += "\nالمنتجات:\n\n";

                cart.forEach(item => {
                    message +=
                        item.name +
                        "\nالكمية: " + item.quantity +
                        "\nالسعر: " +
                        (item.price * item.quantity) +
                        " جنيه\n\n";
                });

                message +=
                    "إجمالي المنتجات: " + productsTotal + " جنيه\n" +
                    "تكلفة الشحن: " + shippingCost + " جنيه\n" +
                    "الإجمالي شامل الشحن: " + finalTotal + " جنيه";
await storeWhatsAppReady;
                const whatsappUrl =
    "https://wa.me/" +
    WHATSAPP_NUMBER +
    "?text=" +
    encodeURIComponent(message);


                if (whatsappWindow) {
                    whatsappWindow.location.href = whatsappUrl;
                } else {
                    window.location.href = whatsappUrl;
                }

            } else {

                // تأكيد الطلب من الموقع
                alert(
                    "تم استلام طلبك بنجاح ❤️\n\n" +
                    "رقم الطلب: " + data.order_id +
                    "\nإجمالي المنتجات: " + productsTotal + " جنيه" +
                    "\nتكلفة الشحن: " + shippingCost + " جنيه" +
                    "\nالإجمالي شامل الشحن: " + finalTotal + " جنيه" +
                    "\n\nشكرًا لثقتك في فِضْفَاضْ."
                );
            }

            // تفريغ السلة بعد نجاح تسجيل الطلب
            cart = [];
            updateCart();

            checkoutForm.reset();
            checkoutForm.hidden = true;
            checkoutButton.hidden = false;

            if (shippingSummary) {
                shippingSummary.hidden = true;
            }

            // تحديث المخزون
            await loadProducts();

        } catch (error) {

            console.error("خطأ في تسجيل الطلب:", error);

            if (whatsappWindow) {
                whatsappWindow.close();
            }

            alert(
                error.message ||
                "حصلت مشكلة أثناء تسجيل الطلب. حاولي مرة تانية."
            );

        } finally {

            submitButtons.forEach(button => {
                button.disabled = false;
            });

            if (selectedButton) {
                selectedButton.textContent =
                    selectedButton.value === "website"
                        ? "إتمام الطلب من الموقع"
                        : "إكمال الطلب عبر واتساب";
            }

        }

    });

}

// =========================================
// DEMO REVIEWS
// =========================================

const reviews = [
    {
        name: "سارة",
        stars: 5,
        comment: "الخامة جميلة جدًا والمقاس مريح والتعامل راقي."
    },
    {
        name: "مريم",
        stars: 5,
        comment: "المنتج طلع جميل جدًا والتجربة كانت لطيفة."
    },
    {
        name: "نور",
        stars: 4,
        comment: "التصميم شيك والخامة مريحة جدًا."
    },
    {
        name: "ملك",
        stars: 5,
        comment: "حبيت التفاصيل والألوان جدًا."
    }
];

function displayReviews() {

    const container =
        document.getElementById("reviews-container");

    if (!container) {
        console.error("لم يتم العثور على reviews-container");
        return;
    }

    container.innerHTML = "";

    reviews.forEach(review => {

        const card = document.createElement("div");
        card.className = "review-card";

        const name = document.createElement("h3");
        name.textContent = review.name;

        const stars = document.createElement("div");
        stars.className = "review-stars";

        stars.textContent =
            "★".repeat(review.stars) +
            "☆".repeat(5 - review.stars);

        const comment = document.createElement("p");
        comment.textContent = review.comment;

        card.appendChild(name);
        card.appendChild(stars);
        card.appendChild(comment);

        container.appendChild(card);

    });

}

// =========================================
// START WEBSITE
// =========================================

displayReviews();
updateCart();
loadProducts();

console.log("FADFAD Store is ready ❤️");
