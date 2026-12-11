const express = require("express")
const router = express.Router()

const { createRazorpayCheckout } = require("../controllers/checkout.js")
const { verifyPayment } = require("../controllers/verifyPayment.js")


router.route('/checkout').post(createRazorpayCheckout)
router.route("/verify").post(verifyPayment)

module.exports = router