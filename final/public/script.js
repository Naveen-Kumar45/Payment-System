const cart = [];

const cartItemsEl = document.getElementById("cartItems");
const cartCountEl = document.getElementById("cart-count");
const subtotalEl = document.getElementById("subtotal");
const totalEl = document.getElementById("total");

function renderCart() {
    cartCountEl.textContent = cart.reduce((sum, i) => sum + i.quantity, 0);

    if (!cart.length) {
        cartItemsEl.innerHTML = `<li class="empty-cart">Your cart is empty.</li>`;
        subtotalEl.textContent = totalEl.textContent = "₹0";
        return;
    }

    const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    subtotalEl.textContent = totalEl.textContent = `₹${total}`;

    cartItemsEl.innerHTML = cart.map((item, idx) => `
        <li class="cart-item">
            <div class="item-info">
                <strong>${item.name}</strong>
                <span class="item-sub">₹${item.price} × ${item.quantity}</span>
            </div>
            <span class="item-price">₹${item.price * item.quantity}</span>
            <button class="remove-item" data-idx="${idx}">Remove</button>
        </li>
    `).join("");
}

document.getElementById("productGrid").addEventListener("click", (e) => {
    if (!e.target.classList.contains("add-btn")) return;
    const card = e.target.closest(".product-card");
    const { id, name, price } = card.dataset;

    const existing = cart.find((i) => i.id === id);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ id, name, price: Number(price), quantity: 1 });
    }
    renderCart();
});

cartItemsEl.addEventListener("click", (e) => {
    if (!e.target.classList.contains("remove-item")) return;
    cart.splice(Number(e.target.dataset.idx), 1);
    renderCart();
});

document.getElementById("clearCartBtn").addEventListener("click", () => {
    cart.length = 0;
    renderCart();
});

document.getElementById("payBtn").addEventListener("click", async () => {
    if (!cart.length) return alert("Your cart is empty.");

    const items = cart.map((item) => ({ productId: item.id, quantity: item.quantity }));
    console.log("Items to checkout:", items);

    try {
        const { data } = await axios.post("/api/payments/checkout", { items });

        const razorpay = new Razorpay({
            key: data.key,
            amount: data.amount,
            currency: data.currency,
            order_id: data.razorpayOrderId,
            name: "Laxmi Stores",
            description: "Everything will be delivered at your doorstep",
            handler: async (paymentResponse) => {
                await axios.post("/api/payments/verify", paymentResponse);
                window.location.href = "./order.html";
            },
            modal: { ondismiss: () => console.log("Payment modal dismissed") },
        });

        razorpay.open();
    } catch (error) {
        console.error("Checkout failed:", error.response?.data || error.message);
        alert("Payment failed. Please try again.");
    }
});
