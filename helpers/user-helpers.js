var db=require('../config/connection')
var collection=require('../config/collections')
const bcrypt=require('bcrypt')   //npm i bcrypt
const { response } = require('express')
var ObjectId=require('mongodb').ObjectId
const Razorpay = require('razorpay');///////
const { resolve } = require('path')
//const { default: products } = require('razorpay/dist/types/products')
//////
var instance = new Razorpay({
  key_id: 'rzp_test_q8OJJIyAJK5mkM',
  key_secret: '9xMUH9HMhxtoY5i5bTRASZQZ',
});

proId= require('mongodb')

module.exports={
    doSignup:(userData)=>{
        return new Promise(async(resolve,reject)=>{
            userData.Password=await bcrypt.hash(userData.Password,10)
            db.get().collection(collection.USER_COLLECTION).insertOne(userData).then((data)=>{
                userData._id=data.insertedId;
            resolve(userData)
            })
        })
    },

    doLogin:(userData)=>{
        return new Promise(async(resolve,reject)=>{
            let loginStatus=false
            let response={}
            let user=await db.get().collection(collection.USER_COLLECTION).findOne({Email:userData.Email})
            if(user){
                bcrypt.compare(userData.Password,user.Password).then((status)=>{
                    if(status){
                        console.log("login suceess");
                        response.user=user
                        response.status=true
                        resolve(response)
                    }else{
                        console.log("login failed");
                        resolve({status:false})
                    }
                })
            }else{
                console.log("login failed not found");
                resolve({status:false})
            }
        })
    },
    addToCart:(proId,userId)=>{
        let proObj={
            item:new ObjectId(proId),
            quantity:1
        }
        return new Promise(async (resolve,reject)=>{
            let userCart=await db.get().collection(collection.CART_COLLECTION).findOne({user:new ObjectId(userId)})
            if(userCart){
                let proExist=userCart.products.findIndex(product=> product.item==proId)
                console.log(proExist)
                if(proExist!=-1){
                    db.get().collection(collection.CART_COLLECTION)
                    .updateOne({user:new ObjectId(userId),'products.item':new ObjectId(proId)},
                    {
                        $inc:{'products.$.quantity':1}
                    }
                ).then(()=>{
                    resolve()
                })
                }else{
                db.get().collection(collection.CART_COLLECTION)
                .updateOne({user:new ObjectId(userId)},
                {
                    $push:{products:proObj}
                }
            ).then((response)=>{
                resolve()
            })
        }
            }else{
                let cartObj={
                    user:new ObjectId(userId),
                    products:[proObj]
                }
                db.get().collection(collection.CART_COLLECTION).insertOne(cartObj).then((response)=>{
                    resolve()
                })
            }
        })
    },
    cartRemove: (proId, userId) => {    //we can this direct way or use ajax method like done previously in changeProduct quantity or in addTocart
        return new Promise((resolve, reject) => {
            db.get().collection(collection.CART_COLLECTION).updateOne(
                { user: new ObjectId(userId) },  
                { $pull: { products: { item: new ObjectId(proId) } } }  
            ).then((response) => {
                resolve(response);
            }) //.catch((err) => {
            //     reject(err);
            // });
        });
    },
    getCartProducts:(userId)=>{
        return new Promise(async (resolve,reject)=>{
            let cartItems=await db.get().collection(collection.CART_COLLECTION).aggregate([
                    {
                        $match:{user:new ObjectId(userId)}
                    },
                    {
                        $unwind:'$products'
                    },
                    {
                        $project:{
                            item:'$products.item',
                            quantity:'$products.quantity'
                        }
                    },
                    {
                        $lookup:{
                            from:collection.PRODUCT_COLLECTION,
                            localField:'item',
                            foreignField:'_id',
                            as:'product'
                        }
                    },
                    {
                        $project:{
                            item:1,quantity:1,product:{$arrayElemAt:['$product',0]}
                        }
                    }
                   
            ]).toArray()
            resolve(cartItems)   

        })
    },
    
    getCartCount:(userId)=>{
        return new Promise(async(resolve,reject)=>{
            let count=0
            let cart=await db.get().collection(collection.CART_COLLECTION).findOne({user:new ObjectId(userId)})
            if(cart){
                count=cart.products.length
            }
            resolve(count)
        })
     },
    changeProductQuantity:(details)=>{
        details.count=parseInt(details.count)
        details.quantity=parseInt(details.quantity)

        return new Promise((resolve,reject)=>{
            if(details.count==-1 && details.quantity==1){
                db.get().collection(collection.CART_COLLECTION)
                    .updateOne({_id:new ObjectId(details.cart)},
                    {
                        $pull:{products:{item:new ObjectId(details.product)}}
                    }
                ).then((response)=>{
                    resolve({removeProduct:true})
                })
            }else{
                db.get().collection(collection.CART_COLLECTION)
                    .updateOne({_id:new ObjectId(details.cart),'products.item':new ObjectId(details.product)},
                    {
                        $inc:{'products.$.quantity':details.count}
                    }
                ).then((response)=>{
                    resolve({status:true})
                })
            }

        })
    },

    getTotalAmount:(userId)=>{
        return new Promise(async (resolve,reject)=>{
            let total=await db.get().collection(collection.CART_COLLECTION).aggregate([
                    {
                        $match:{user:new ObjectId(userId)}
                    },
                    {
                        $unwind:'$products'
                    },
                    {
                        $project:{
                            item:'$products.item',
                            quantity:'$products.quantity'
                        }
                    },
                    {
                        $lookup:{
                            from:collection.PRODUCT_COLLECTION,
                            localField:'item',
                            foreignField:'_id',
                            as:'product'
                        }
                    },
                    {
                        $project:{
                            item:1,quantity:1,product:{$arrayElemAt:['$product',0]}
                        }
                    },
                    {
                        $group:{
                            _id:null,
                            total:{$sum:{$multiply:['$quantity',{$toInt:'$product.price'}]}}
                        }
                    }
                  
            ]).toArray()
            resolve(total[0].total)
            // if (total && total.length > 0) {
            //     resolve(total[0].total);
            // } else {
            //     // Handle the case where 'total' is undefined or empty
            //     reject('Total is undefined or empty');
            // }
            
        
        })

     },
    placeOrder:(order,products,total)=>{
        return new Promise((resolve,reject)=>{
            console.log(order,products,total)
            let status=order['payment-method']==='COD'?'placed':'pending'
            let orderObj={
                deliveryDetails:{
                    mobile:order.mobile,
                    address:order.address,
                    pincode:order.pincode
                },
                userId:new ObjectId(order.userId),
                paymentMethod:order['payment-method'],
                products:products,
                totalAmount:total,
                status:status,
                date:new Date()
            }

            db.get().collection(collection.ORDER_COLLECTION).insertOne(orderObj).then((response)=>{
                db.get().collection(collection.CART_COLLECTION).deleteOne({user:new ObjectId(order.userId)})
                resolve(response.insertId)
            })
        })
    },
    getCartProductList:(userId)=>{
        return new Promise(async(resolve,reject)=>{
            let cart=await db.get().collection(collection.CART_COLLECTION).findOne({user:new ObjectId(userId)})
            resolve(cart.products)
        })
    },

    getUserOrders:(userId)=>{
        return new Promise(async(resolve,reject)=>{
            console.log(userId)
            let orders=await db.get().collection(collection.ORDER_COLLECTION)
              .find({userId:new ObjectId(userId)}).toArray()
            console.log(orders);
            resolve(orders)
        })
    },

    getOrderProducts:(orderId)=>{
        return new Promise(async (resolve,reject)=>{
            let orderItems=await db.get().collection(collection.ORDER_COLLECTION).aggregate([
                    {
                        $match:{_id:new ObjectId(orderId)}
                    },
                    {
                        $unwind:'$products'
                    },
                    {
                        $project:{
                            item:'$products.item',
                            quantity:'$products.quantity'
                        }
                    },
                    {
                        $lookup:{
                            from:collection.PRODUCT_COLLECTION,
                            localField:'item',
                            foreignField:'_id',
                            as:'product'
                        }
                    },
                    {
                        $project:{
                            item:1,quantity:1,product:{$arrayElemAt:['$product',0]}
                        }
                    }
                   
            ]).toArray()
            resolve(orderItems)

        })
    },
    generateRazorpay:(orderId,total)=>{
        return new Promise((resolve,reject)=>{
                
    var options = {
        amount: total*100,  // Amount is in currency subunits. Default currency is INR. Hence, 50000 refers to 50000 paise
        currency: "INR",
        receipt: ""+orderId
    };
        instance.orders.create(options, function(err, order) {
        if(err){
        console.log(order);
        }else{
            console.log("new order:",order)
            resolve(order)
        }
    });
        })
    },
    verifyPayment:(details)=>{
        return new Promise((resolve,reject)=>{
            const crypto = require('crypto');
            let hmac = crypto.createHmac('sha256','9xMUH9HMhxtoY5i5bTRASZQZ')

            hmac.update(details['payment[razorpay_order_id]']+'|'+details['payment[razorpay_payment_id]'])
            hmac=hmac.digest('hex')
            if(hmac==details['payment[razorpay_signature]']){
                resolve()
            }else{
                reject()
            }
        })
    },
    changePaymentStatus:(orderId)=>{
        
        return new Promise((resolve,reject)=>{
            db.get().collection(collection.ORDER_COLLECTION)
            .updateOne({_id:new ObjectId(orderId)},
            {
                $set:{
                    status:'placed'
                }
            }
        ).then(()=>{
            resolve()
        })
        })
    }


    
    







}
    // doLogin: async (userData) => {
    //     try {
    //         let loginStatus = false;
    //         let response = {};
    
    //         // Fetch user data from the database
    //         let user = await db.get().collection(collection.USER_COLLECTION).findOne({ Email: userData.Email });
            
    //         if (user) {
    //             // Check if passwords are properly received
    //             if (!userData.Password || !user.Password) {
    //                 console.error("Password missing: userData.Password or user.Password is undefined.");
    //                 return { loginStatus: false, response: { message: "Password not provided or invalid." } };
    //             }
    
    //             // Log the values to check them
    //             console.log("Plaintext Password: ", userData.Password);
    //             console.log("Hashed Password: ", user.Password);
    
    //             // Compare passwords using bcrypt
    //             const status = await bcrypt.compare(userData.Password, user.Password);
                
    //             if (status) {
    //                 console.log("login success");
    //                 loginStatus = true;
    //             } else {
    //                 console.log("login failed: wrong password");
    //             }
    //         } else {
    //             console.log("login failed: user not found");
    //         }
    
    //         // Return response (you can also return a specific status or data)
    //         return { loginStatus, response };
            
    //     } catch (error) {
    //         console.error("Error during login:", error);
    //         return { loginStatus: false, response: { message: "An error occurred during login" } };
    //     }
    // }
    

//}



//chatgpt

// var db = require('../config/connection');
// var collection = require('../config/collections');
// const bcrypt = require('bcrypt'); // npm i bcrypt

// module.exports = {
//     doSignup: (userData) => {
//         return new Promise(async (resolve, reject) => {
//             try {
//                 // Ensure the password is provided and not empty
//                 if (!userData.Password || userData.Password.trim() === '') {
//                     reject('Password is required');
//                     return;
//                 }

//                 // Check if the email already exists in the database
//                 const existingUser = await db.get().collection(collection.USER_COLLECTION).findOne({ email: userData.email });
//                 if (existingUser) {
//                     // Reject if email already exists
//                     reject('Email is already registered');
//                     return;
//                 }

//                 // Hash the password
//                 const hashedPassword = await bcrypt.hash(userData.Password, 10);

//                 // Update the user data with the hashed password
//                 userData.Password = hashedPassword;

//                 // Insert user into the database
//                 const result = await db.get().collection(collection.USER_COLLECTION).insertOne(userData);

//                 // Return the inserted user data
//                 resolve(result.ops ? result.ops[0] : result);
//             } catch (error) {
//                 reject(error);
//             }
//         });
//     },
// };
