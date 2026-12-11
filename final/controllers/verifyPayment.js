require("dotenv").config()
const createError = require("http-errors")
const statusCodes = require("http-status-codes")
const crypto = require("crypto")

const RazorPay = require("razorpay")

const razorpay = new RazorPay({
    key_id:process.env.RAZORPAY_API_KEY, 
    key_secret:process.env.RAZORPAY_SECRET_KEY 
})

//middlewares
const Order = require("../models/orders")
const { stat } = require("fs/promises")


const verifyPayment = async (req,res) => {
    try{
        const {                        
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        }=req.body

        const order = await Order.findOne({    
            razorpayOrderId : razorpay_order_id
        })

        if (!order){
            return res.status(statusCodes.BAD_REQUEST).json({
                success : false,
                msg : "Order Not Found, Invalid Order ID"
            })
        }

        console.log("Razorpay Signature :", razorpay_signature)

        const generatedSignature = crypto.createHmac('sha256',process.env.RAZORPAY_SECRET_KEY).update(order.razorpayOrderId + "|" + razorpay_payment_id).digest("hex")

        console.log("Generated Signature :", generatedSignature)

        if (generatedSignature !== razorpay_signature){
            return res.status(statusCodes.BAD_REQUEST).json({
                success : false,
                msg : "Payment verification failed , Invalid signature"
            })
        }

        console.log("Payment signature Verified")

        const payment = await razorpay.payments.fetch(razorpay_payment_id) // this 

        if (payment.status === "failed"){

            order.status = "failed"
            await order.save()

            return res.status(statusCodes.OK).json({
                success : false,
                status : "failed",
                msg : "Payment failed. Your order was not placed."
            })
        }

        if (payment.status === "authorized"){ //

            // Payment is authorized but not captured yet.
            // Do NOT mark the order as paid.

            return res.status(statusCodes.OK).json({
                success : false,
                status: "processing",
                msg: "Payment is being processed. Please wait for confirmation."
            })
        }

        order.status = "paid"
        order.razorpayPaymentId = razorpay_payment_id
        order.razorpaySignature = razorpay_signature

        await order.save();

        return res.status(statusCodes.OK).json({
            success: true,
            msg: "Payment is captured and Order placed successfully"
        });

    }
    catch(err){

        console.log("Error occured :", err)

        return res.status(statusCodes.INTERNAL_SERVER_ERROR).json({
            msg : "Payment Verification Failed"
        })
    }
}

module.exports = {verifyPayment}