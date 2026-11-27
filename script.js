const firebaseConfig = {
    apiKey: "AIzaSyAwgH0n4RfVpdteEVSa7wEHkuKQoWgNqfQ",
    authDomain: "raff-bookstore.firebaseapp.com",
    projectId: "raff-bookstore",
    storageBucket: "raff-bookstore.firebasestorage.app",
    messagingSenderId: "448632231426",
    appId: "1:448632231426:web:3863759c7feb82b0f6791b",
    measurementId: "G-74630975EZ"
};

let db = null;
if (typeof firebase !== "undefined") {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    db = firebase.firestore();
}

let cart = JSON.parse(localStorage.getItem("raffCart")) || [];

function saveCart() {
    localStorage.setItem("raffCart", JSON.stringify(cart));
}

function updateCartCount() {
    const countElements = document.querySelectorAll("#cart-count");
    const totalItems = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    countElements.forEach(el => {
        el.textContent = totalItems;
    });
}

function addToCart(bookName, price) {
    const cleanPrice = Number(price);
    const existingItem = cart.find(item => item.name === bookName);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            name: bookName,
            price: cleanPrice,
            quantity: 1
        });
    }
    saveCart();
    updateCartCount();
    renderCart();
    renderCheckoutSummary();
    alert('تمت إضافة "' + bookName + '" إلى السلة بنجاح');
}

function renderCart() {
    const cartItemsContainer = document.getElementById("cart-items");
    const totalPriceElement = document.getElementById("cart-total");
    if (!cartItemsContainer) return;
    cartItemsContainer.innerHTML = "";
    if (cart.length === 0) {
        cartItemsContainer.innerHTML =
            '<div class="empty-cart">' +
            '<p>السلة فارغة حالياً.</p>' +
            '<a href="books.html" class="browse-btn">تصفح الفئات</a>' +
            '</div>';
        if (totalPriceElement) totalPriceElement.textContent = "0 جنيه";
        return;
    }
    let total = 0;
    cart.forEach((item, index) => {
        const itemSubtotal = Number(item.price) * Number(item.quantity);
        total += itemSubtotal;
        const row = document.createElement("div");
        row.className = "cart-item-card";
        row.innerHTML =
            '<div class="cart-item-info">' +
            '<h3>' + item.name + '</h3>' +
            '<p>سعر النسخة: ' + Number(item.price).toLocaleString() + ' جنيه</p>' +
            '</div>' +
            '<div class="cart-item-controls">' +
            '<button type="button" onclick="changeQuantity(' + index + ', -1)">-</button>' +
            '<span>' + item.quantity + '</span>' +
            '<button type="button" onclick="changeQuantity(' + index + ', 1)">+</button>' +
            '</div>' +
            '<div class="cart-item-subtotal">' +
            '<strong>' + itemSubtotal.toLocaleString() + ' جنيه</strong>' +
            '<button type="button" class="remove-btn" onclick="removeItem(' + index + ')">حذف</button>' +
            '</div>';
        cartItemsContainer.appendChild(row);
    });
    if (totalPriceElement) {
        totalPriceElement.textContent = total.toLocaleString() + " جنيه";
    }
}

function changeQuantity(index, delta) {
    if (!cart[index]) return;
    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }
    saveCart();
    updateCartCount();
    renderCart();
    renderCheckoutSummary();
}

function removeItem(index) {
    cart.splice(index, 1);
    saveCart();
    updateCartCount();
    renderCart();
    renderCheckoutSummary();
}

function renderCheckoutSummary() {
    const countEl = document.getElementById("checkout-count");
    const totalEl = document.getElementById("checkout-total");
    if (!countEl || !totalEl) return;
    const totalItems = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const totalPrice = cart.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity)), 0);
    countEl.textContent = totalItems;
    totalEl.textContent = totalPrice.toLocaleString() + " جنيه";
}

function generateOrderCode() {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return "RAAF-" + randomNum;
}

function buildAutoReplyMessage(name, orderCode, totalFormatted, paymentMethod) {
    return (
        "مرحباً " + name + "، تم استلام طلبك بنجاح في متجر RAAF | رفّ برقم (" +
        orderCode + ") بإجمالي (" + totalFormatted + ") وطريقة الدفع (" +
        paymentMethod + "). حالة الطلب الحالية: قيد المراجعة، وسيتم إشعارك بأي تحديث أو رد من الإدارة عبر صفحة متابعة الطلب."
    );
}

async function submitOrder(event) {
    event.preventDefault();
    if (cart.length === 0) {
        alert("السلة فارغة! أضيفي كتباً أولاً من صفحة الفئات.");
        return;
    }

    const name = document.getElementById("customer-name").value.trim();
    const phone = document.getElementById("customer-phone").value.trim();
    const address = document.getElementById("customer-address").value.trim();
    const paymentSelect = document.getElementById("payment-method");
    const paymentMethod = paymentSelect ? paymentSelect.value : "غير محدد";

    const totalPrice = cart.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity)), 0);
    const totalFormatted = totalPrice.toLocaleString() + " جنيه";
    const orderedItems = cart.map(item => item.name + " (" + item.quantity + ")").join("، ");
    const orderCode = generateOrderCode();
    const autoReply = buildAutoReplyMessage(name, orderCode, totalFormatted, paymentMethod);
    const status = "قيد المراجعة";

    const orderData = {
        orderCode: orderCode,
        name: name,
        phone: phone,
        address: address,
        paymentMethod: paymentMethod,
        items: orderedItems,
        total: totalPrice,
        status: status,
        autoReply: autoReply,
        adminReply: "",
        createdAt: new Date().toISOString()
    };

    const orders = JSON.parse(localStorage.getItem("raffOrders")) || [];
    orders.push(orderData);
    localStorage.setItem("raffOrders", JSON.stringify(orders));

    if (db) {
        try {
            await db.collection("orders").add(orderData);
        } catch (err) {
            console.error(err);
        }
    }

    cart = [];
    saveCart();
    updateCartCount();
    renderCheckoutSummary();

    document.getElementById("checkout-form").style.display = "none";
    const confirmBox = document.getElementById("order-confirmation");
    confirmBox.style.display = "block";
    confirmBox.innerHTML =
        '<h3>تم تأكيد طلبك بنجاح!</h3>' +
        '<p><strong>رقم الطلب:</strong> ' + orderCode + '</p>' +
        '<p><strong>الحالة:</strong> ' + status + '</p>' +
        '<p><strong>الاسم:</strong> ' + name + '</p>' +
        '<p><strong>الكتب:</strong> ' + orderedItems + '</p>' +
        '<p><strong>الإجمالي:</strong> ' + totalFormatted + '</p>' +
        '<p><strong>الرد الآلي الفوري:</strong> ' + autoReply + '</p>' +
        '<a href="track.html?code=' + encodeURIComponent(orderCode) + '" class="browse-btn">متابعة الطلب والردود</a>' +
        ' <a href="books.html" class="browse-btn">العودة إلى الفئات</a>';
}

function searchBooksFromHome() {
    const input = document.getElementById("home-search-input");
    if (!input) return;
    const query = input.value.trim();
    if (query === "") {
        window.location.href = "books.html";
    } else {
        window.location.href = "books.html?search=" + encodeURIComponent(query);
    }
}

function filterBooks(query) {
    const cards = document.querySelectorAll(".book-card");
    const columns = document.querySelectorAll(".books-list-column");
    const statusEl = document.getElementById("search-status");
    if (!cards.length) return;
    const cleanQuery = query.trim().toLowerCase();
    let visibleCount = 0;
    cards.forEach(card => {
        const text = card.textContent.toLowerCase();
        if (cleanQuery === "" || text.includes(cleanQuery)) {
            card.style.display = "flex";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });
    columns.forEach(col => {
        const visibleCardsInCol = Array.from(col.querySelectorAll(".book-card")).filter(c => c.style.display !== "none");
        col.style.display = visibleCardsInCol.length > 0 ? "flex" : "none";
    });
    if (statusEl) {
        if (cleanQuery === "") {
            statusEl.textContent = "";
        } else if (visibleCount === 0) {
            statusEl.textContent = 'لا توجد نتائج مطابقة لـ "' + query + '"';
        } else {
            statusEl.textContent = 'نتائج البحث عن "' + query + '" (' + visibleCount + ' مرجع)';
        }
    }
}

function clearSearch() {
    const searchInput = document.getElementById("category-search-input");
    if (searchInput) {
        searchInput.value = "";
    }
    filterBooks("");
    if (window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, "books.html");
    }
}

document.addEventListener("DOMContentLoaded", function () {
    updateCartCount();
    renderCart();
    renderCheckoutSummary();
    const params = new URLSearchParams(window.location.search);
    const searchQuery = params.get("search");
    if (searchQuery) {
        const categoryInput = document.getElementById("category-search-input");
        if (categoryInput) {
            categoryInput.value = searchQuery;
        }
        filterBooks(searchQuery);
    }
});

